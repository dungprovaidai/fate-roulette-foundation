// 2.5D vector renderer: 3D rig points are projected for ANY view azimuth and drawn as lit, outlined,
// cel-shaded SVG primitives (tubes, ellipsoids, cloth, surface decals). Output is a plain SVG string,
// so it works in the browser, in Remotion, and in Node (PNG export via resvg). No wall-clock, no Math.random.
import { Frame, V3, dirW, dot, norm, sub, vlen, toW } from './math3';
import { lerp } from '../../../core/math';

export interface LightCfg {
  name: string;
  key: V3; // view-space direction toward the key light (x right, y up, z toward camera)
  keyCol: string; shadowCol: string; rim: string | null; rimAmt: number; shadowK: number; hiAmt: number; tint: number;
}
export const LIGHTS: Record<string, LightCfg> = {
  neutral: { name: 'neutral', key: [-0.45, 0.55, 0.7], keyCol: '#ffffff', shadowCol: '#46507a', rim: null, rimAmt: 0, shadowK: 0.5, hiAmt: 0.3, tint: 0.02 },
  cinematic: { name: 'cinematic', key: [-0.78, 0.5, 0.38], keyCol: '#ffcf93', shadowCol: '#1a1745', rim: '#6fc4ff', rimAmt: 0.85, shadowK: 0.3, hiAmt: 0.5, tint: 0.16 },
};

const h2r = (h: string): number[] => {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const r2h = (r: number[]) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number) => { const x = h2r(a), y = h2r(b); return r2h(x.map((v, i) => v + (y[i] - v) * t)); };
export const dk = (h: string, a: number) => mix(h, '#000000', a);
export const lt = (h: string, a: number) => mix(h, '#ffffff', a);

export interface Style {
  c?: string; line?: string; lw?: number; bias?: number; cap?: boolean; op?: number;
  shade?: boolean; hi?: boolean; rim?: boolean; seg?: number; fillOnly?: boolean; shadeAmt?: number;
}
export interface Samp { x: number; y: number; z: number; r: number; nx: number; ny: number }
export type Rad = number | [number, number];
export interface Surf { x: number; y: number; z: number; nd: number; m: string }
const f1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

export class Scene {
  items: { z: number; s: string }[] = [];
  defs: string[] = [];
  n = 0;
  r: V3; d: V3; cosE: number; sinE: number;
  l2: [number, number]; lxy: number; lz: number;
  private cc = new Map<string, { base: string; shade: string; hi: string; line: string }>();
  constructor(public az: number, public light: LightCfg, public uid = 'c', public elev = 12) {
    const a = (az * Math.PI) / 180;
    this.r = [Math.sin(a), 0, Math.cos(a)];
    this.d = [Math.cos(a), 0, -Math.sin(a)];
    this.cosE = Math.cos((elev * Math.PI) / 180);
    this.sinE = Math.sin((elev * Math.PI) / 180);
    const k = norm(light.key);
    this.lxy = Math.hypot(k[0], k[1]) || 0.001;
    this.l2 = [k[0] / this.lxy, -k[1] / this.lxy];
    this.lz = k[2];
  }
  id(p = 'i') { return `${this.uid}${p}${this.n++}`; }
  P(p: V3) { return { x: dot(p, this.r), y: -p[1] * this.cosE + dot(p, this.d) * this.sinE, z: dot(p, this.d) }; }
  D2(w: V3) { return { x: dot(w, this.r), y: -w[1] * this.cosE + dot(w, this.d) * this.sinE, z: dot(w, this.d) }; }
  add(z: number, s: string) { this.items.push({ z, s }); }
  col(hex: string) {
    let c = this.cc.get(hex);
    if (!c) {
      const L = this.light;
      c = {
        base: mix(hex, L.keyCol, L.tint),
        shade: mix(dk(hex, 0.36), L.shadowCol, 0.42),
        hi: mix(lt(hex, 0.3), L.keyCol, 0.5),
        line: mix(dk(hex, 0.72), L.shadowCol, 0.45),
      };
      this.cc.set(hex, c);
    }
    return c;
  }
  rs(r: Rad, f?: Frame) {
    if (typeof r === 'number') return r;
    if (!f) return Math.max(r[0], r[1]);
    return Math.max(1.2, Math.hypot(r[0] * dot(f.z, this.r), r[1] * dot(f.x, this.r)) * 1);
  }
  grad(id: string, svg: string) { this.defs.push(svg.replace('%ID%', id)); return id; }
  /** radial glow gradient (cached per colour) */
  glow(color: string) {
    const key = 'g' + color.replace('#', '');
    const id = `${this.uid}${key}`;
    if (!this.defs.some((d) => d.includes(`id="${id}"`)))
      this.defs.push(`<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="1"/><stop offset=".35" stop-color="${color}" stop-opacity=".55"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`);
    return `url(#${id})`;
  }

  /** Tapered, outlined, cel-lit tube along a 3D polyline. Returns dense screen samples for decorating. */
  tube(pts: V3[], rad: Rad[], st: Style = {}, fr?: Frame[]): Samp[] {
    const sp = pts.map((p) => this.P(p));
    const rr = rad.map((r, i) => this.rs(r, fr?.[i]));
    const seg = st.seg ?? 5, n = sp.length;
    const o: Samp[] = [];
    const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    for (let i = 0; i < n - 1; i++) {
      const a = sp[Math.max(0, i - 1)], b = sp[i], c = sp[i + 1], d = sp[Math.min(n - 1, i + 2)];
      for (let k = 0; k < seg; k++) {
        const t = k / seg, e = t * t * (3 - 2 * t);
        o.push({ x: cr(a.x, b.x, c.x, d.x, t), y: cr(a.y, b.y, c.y, d.y, t), z: lerp(b.z, c.z, t), r: lerp(rr[i], rr[i + 1], e), nx: 0, ny: 0 });
      }
    }
    o.push({ x: sp[n - 1].x, y: sp[n - 1].y, z: sp[n - 1].z, r: rr[n - 1], nx: 0, ny: 0 });
    const m = o.length - 1;
    for (let i = 0; i <= m; i++) {
      const a = o[Math.max(0, i - 1)], b = o[Math.min(m, i + 1)];
      let tx = b.x - a.x, ty = b.y - a.y;
      const l = Math.hypot(tx, ty);
      if (l < 1e-6) { tx = 0; ty = -1; } else { tx /= l; ty /= l; }
      o[i].nx = ty; o[i].ny = -tx;
    }
    const E = (i: number, u: number) => `${f1(o[i].x + o[i].nx * o[i].r * u)} ${f1(o[i].y + o[i].ny * o[i].r * u)}`;
    const cap = st.cap !== false;
    let d = 'M' + E(0, 1);
    for (let i = 1; i <= m; i++) d += 'L' + E(i, 1);
    d += cap ? `A${f1(o[m].r)} ${f1(o[m].r)} 0 0 1 ${E(m, -1)}` : 'L' + E(m, -1);
    for (let i = m - 1; i >= 0; i--) d += 'L' + E(i, -1);
    d += cap ? `A${f1(o[0].r)} ${f1(o[0].r)} 0 0 1 ${E(0, 1)}Z` : 'Z';
    const c = this.col(st.c ?? '#888888');
    const line = st.line ?? c.line, lw = st.lw ?? 1.6;
    let s = lw > 0 ? `<path d="${d}" fill="${line}" stroke="${line}" stroke-width="${f1(lw * 2)}" stroke-linejoin="round"/>` : '';
    s += `<path d="${d}" fill="${c.base}"/>`;
    if (st.shade !== false) {
      const lzE = this.light.shadowK * (st.shadeAmt ?? 1);
      const A = o.map((q) => (q.nx * this.l2[0] + q.ny * this.l2[1]) * this.lxy);
      const runs = (fnU: (a: number) => [number, number] | null, fill: string, op: number) => {
        let out = '';
        let i = 0;
        while (i <= m) {
          const sg = Math.sign(A[i]);
          let j = i;
          while (j + 1 <= m && Math.sign(A[j + 1]) === sg) j++;
          if (j > i) {
            let top = '', bot = '';
            let ok = true;
            for (let k = i; k <= j; k++) {
              const uu = fnU(A[k]);
              if (!uu) { ok = false; break; }
              top += (k === i ? 'M' : 'L') + E(k, uu[0]);
              bot = 'L' + E(k, uu[1]) + bot;
            }
            if (ok) out += `<path d="${top}${bot}Z" fill="${fill}" fill-opacity="${op}"/>`;
          }
          i = j + 1;
        }
        return out;
      };
      s += runs((a) => { const sg = Math.sign(a) || 1; const ut = -sg * lzE / Math.hypot(a, lzE); return [-sg * 1.0, ut]; }, c.shade, 1);
      if (this.light.rim && st.rim !== false) s += runs((a) => { const sg = Math.sign(a) || 1; return [-sg * 1.0, -sg * 0.72]; }, this.light.rim, this.light.rimAmt * 0.75);
      if (st.hi !== false) s += runs((a) => { const sg = Math.sign(a) || 1; if (Math.abs(a) < 0.12) return null; const uh = a / Math.hypot(a, lzE); return [uh - sg * 0.02, uh * 0.55 - sg * 0.1]; }, c.hi, this.light.hiAmt);
    }
    const zz = o.reduce((q, w) => q + w.z, 0) / o.length + (st.bias ?? 0);
    this.add(zz, st.op !== undefined && st.op < 1 ? `<g opacity="${st.op}">${s}</g>` : s);
    return o;
  }

  /** Projected silhouette ellipse of a 3D ellipsoid (centre c, local axes in frame f, semi-axes ax). */
  ellParams(c: V3, f: Frame | null, ax: V3) {
    const F = f ?? { o: c, x: [1, 0, 0] as V3, y: [0, 1, 0] as V3, z: [0, 0, 1] as V3 };
    const vs = [F.x, F.y, F.z].map((a, i) => this.D2([a[0] * ax[i], a[1] * ax[i], a[2] * ax[i]]));
    let sxx = 0, syy = 0, sxy = 0;
    for (const v of vs) { sxx += v.x * v.x; syy += v.y * v.y; sxy += v.x * v.y; }
    const tr = (sxx + syy) / 2, df = Math.sqrt(((sxx - syy) / 2) ** 2 + sxy * sxy);
    const p = this.P(c);
    return { x: p.x, y: p.y, z: p.z, rx: Math.sqrt(Math.max(0.5, tr + df)), ry: Math.sqrt(Math.max(0.5, tr - df)), rot: (0.5 * Math.atan2(2 * sxy, sxx - syy) * 180) / Math.PI };
  }
  ell(c: V3, f: Frame | null, ax: V3, st: Style = {}) {
    const e = this.ellParams(c, f, ax);
    const col = this.col(st.c ?? '#888888');
    const line = st.line ?? col.line, lw = st.lw ?? 1.6;
    const tf = `transform="rotate(${f1(e.rot)} ${f1(e.x)} ${f1(e.y)})"`;
    const geo = `cx="${f1(e.x)}" cy="${f1(e.y)}" rx="${f1(e.rx)}" ry="${f1(e.ry)}"`;
    let s = lw > 0 ? `<ellipse ${geo} ${tf} fill="${line}" stroke="${line}" stroke-width="${f1(lw * 2)}"/>` : '';
    if (st.shade === false) s += `<ellipse ${geo} ${tf} fill="${col.base}"/>`;
    else {
      const rr = (e.rot * Math.PI) / 180, cr = Math.cos(rr), sr = Math.sin(rr);
      const lx = this.l2[0] * cr + this.l2[1] * sr, ly = -this.l2[0] * sr + this.l2[1] * cr;
      const k = 0.3 * (st.shadeAmt ?? 1);
      const gid = this.id('g');
      const rim = this.light.rim && st.rim !== false ? this.light.rim : col.shade;
      this.defs.push(`<radialGradient id="${gid}" cx=".5" cy=".5" r=".5" fx="${r2(0.5 + lx * k)}" fy="${r2(0.5 + ly * k)}"><stop offset="0" stop-color="${col.hi}"/><stop offset=".06" stop-color="${col.hi}"/><stop offset=".07" stop-color="${col.base}"/><stop offset=".76" stop-color="${col.base}"/><stop offset=".77" stop-color="${col.shade}"/><stop offset=".93" stop-color="${col.shade}"/><stop offset=".94" stop-color="${rim}"/><stop offset="1" stop-color="${rim}"/></radialGradient>`);
      s += `<ellipse ${geo} ${tf} fill="url(#${gid})"/>`;
    }
    this.add(e.z + (st.bias ?? 0), st.op !== undefined && st.op < 1 ? `<g opacity="${st.op}">${s}</g>` : s);
    return e;
  }

  /** Closed flat shape (cloth, armour plate, cape) from 3D points; banded cel gradient along the light direction. */
  poly(pts: V3[], st: Style = {}, smooth = true, zOverride?: number) {
    const sp = pts.map((p) => this.P(p));
    const n = sp.length;
    let d = '';
    if (smooth && n > 2) {
      const mid = (a: number, b: number) => ({ x: (sp[a].x + sp[b].x) / 2, y: (sp[a].y + sp[b].y) / 2 });
      const m0 = mid(n - 1, 0);
      d = `M${f1(m0.x)} ${f1(m0.y)}`;
      for (let i = 0; i < n; i++) { const m = mid(i, (i + 1) % n); d += `Q${f1(sp[i].x)} ${f1(sp[i].y)} ${f1(m.x)} ${f1(m.y)}`; }
      d += 'Z';
    } else d = 'M' + sp.map((p) => `${f1(p.x)} ${f1(p.y)}`).join('L') + 'Z';
    const c = this.col(st.c ?? '#888888');
    const line = st.line ?? c.line, lw = st.lw ?? 1.4;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of sp) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const ext = Math.abs(((x1 - x0) / 2) * this.l2[0]) + Math.abs(((y1 - y0) / 2) * this.l2[1]) + 0.01;
    const gid = this.id('p');
    if (st.shade !== false)
      this.defs.push(`<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${f1(cx - this.l2[0] * ext)}" y1="${f1(cy - this.l2[1] * ext)}" x2="${f1(cx + this.l2[0] * ext)}" y2="${f1(cy + this.l2[1] * ext)}"><stop offset="0" stop-color="${c.shade}"/><stop offset=".34" stop-color="${c.shade}"/><stop offset=".36" stop-color="${c.base}"/><stop offset=".84" stop-color="${c.base}"/><stop offset=".86" stop-color="${c.hi}"/><stop offset="1" stop-color="${c.hi}"/></linearGradient>`);
    let s = lw > 0 ? `<path d="${d}" fill="${line}" stroke="${line}" stroke-width="${f1(lw * 2)}" stroke-linejoin="round"/>` : '';
    s += `<path d="${d}" fill="${st.shade === false ? c.base : `url(#${gid})`}"/>`;
    const z = zOverride ?? sp.reduce((a, p) => a + p.z, 0) / n + (st.bias ?? 0);
    this.add(z, st.op !== undefined && st.op < 1 ? `<g opacity="${st.op}">${s}</g>` : s);
  }

  /** Surface anchor on an ellipsoid at (lon, lat) degrees; returns facing (nd) and an affine map for 2D decals. */
  surf(c: V3, f: Frame, ax: V3, lon: number, lat: number): Surf {
    const lo = (lon * Math.PI) / 180, la = (lat * Math.PI) / 180;
    const cl = Math.cos(la), sl = Math.sin(la), co = Math.cos(lo), so = Math.sin(lo);
    const loc: V3 = [ax[0] * cl * co, ax[1] * sl, ax[2] * cl * so];
    const tu = norm([-ax[0] * cl * so, 0, ax[2] * cl * co] as V3);
    const tv = norm([-ax[0] * sl * co, ax[1] * cl, -ax[2] * sl * so] as V3);
    const nl = norm([(cl * co) / ax[0], sl / ax[1], (cl * so) / ax[2]] as V3);
    const p = this.P(toW({ ...f, o: c }, loc));
    const su = this.D2(dirW(f, tu)), sv = this.D2(dirW(f, tv));
    const nd = dot(dirW(f, nl), this.d);
    return { x: p.x, y: p.y, z: p.z, nd, m: `matrix(${r2(su.x)} ${r2(su.y)} ${r2(-sv.x)} ${r2(-sv.y)} ${f1(p.x)} ${f1(p.y)})` };
  }
  /** Draw 2D art (in local px, y-down) wrapped onto a surface anchor. Hidden when facing away. */
  decal(sf: Surf, svg: string, bias = 0.6, minNd = 0.08) {
    if (sf.nd < minNd) return false;
        this.add(sf.z + bias, `<g transform="${sf.m}">${svg}</g>`);
    return true;
  }
  /** Screen-space art anchored at a 3D point. */
  flat(p: V3, svg: string, bias = 0.5, rot = 0, sc = 1) {
    const q = this.P(p);
    this.add(q.z + bias, `<g transform="translate(${f1(q.x)} ${f1(q.y)}) rotate(${f1(rot)}) scale(${sc})">${svg}</g>`);
  }
  /** Draw a screen-space polyline/path through projected 3D points. */
  line(pts: V3[], stroke: string, w: number, z?: number, op = 1, dash?: string) {
    const sp = pts.map((p) => this.P(p));
    const d = 'M' + sp.map((p) => `${f1(p.x)} ${f1(p.y)}`).join('L');
    this.add(z ?? sp.reduce((a, p) => a + p.z, 0) / sp.length, `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${op}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`);
  }
  svg() {
    const it = this.items.slice().sort((a, b) => a.z - b.z);
    return `<defs>${this.defs.join('')}</defs>` + it.map((i) => i.s).join('');
  }
}

/** Fur / frost / scale tufts along both silhouettes of a tube sample set. */
export function tufts(sc: Scene, T: Samp[], o: { c: string; c2?: string; every?: number; len: number; spread?: number; seed?: number; z?: number; side?: 'both' | 'l' | 'r'; from?: number; to?: number; flow?: number; w?: number; lw?: number; skip?: number }) {
  let s = '';
  const every = o.every ?? 2, col = sc.col(o.c), col2 = sc.col(o.c2 ?? o.c);
  const a = Math.floor((o.from ?? 0) * (T.length - 1)), b = Math.floor((o.to ?? 1) * (T.length - 1));
  for (let i = a; i <= b; i += every) {
    const q = T[i];
    for (const sd of [1, -1]) {
      if (o.side === 'l' && sd < 0) continue;
      if (o.side === 'r' && sd > 0) continue;
      const hsh = Math.sin(i * 12.9898 + sd * 78.233 + (o.seed ?? 0) * 3.7) * 43758.5453;
      const rr = hsh - Math.floor(hsh);
      if (rr < (o.skip ?? 0)) continue;
      const L = o.len * (0.6 + rr * 0.8) * Math.min(1, q.r / 6 + 0.5);
      const tx = -q.ny, ty = q.nx; // tangent
      const px = q.x + q.nx * q.r * sd * 0.94, py = q.y + q.ny * q.r * sd * 0.94;
      const fl = o.flow ?? 0.6;
      const ex = px + q.nx * sd * L * 0.8 + tx * L * fl, ey = py + q.ny * sd * L * 0.8 + ty * L * fl;
      const w = (o.w ?? 0.38) * L + 1;
      const bx = tx * w, by = ty * w;
      const cxm = px + q.nx * sd * L * 0.55, cym = py + q.ny * sd * L * 0.55;
      s += `<path d="M${f1(px - bx)} ${f1(py - by)}Q${f1(cxm - bx * 0.2)} ${f1(cym - by * 0.2)} ${f1(ex)} ${f1(ey)}Q${f1(cxm + bx * 0.8 + tx * L * 0.1)} ${f1(cym + by * 0.8 + ty * L * 0.1)} ${f1(px + bx)} ${f1(py + by)}Z" fill="${rr > 0.5 ? col.base : col2.base}" stroke="${col.line}" stroke-width="${o.lw ?? 0.7}" stroke-linejoin="round"/>`;
    }
  }
  const z = o.z ?? T.reduce((p, q) => p + q.z, 0) / T.length + 0.2;
  sc.add(z, s);
}
export { vlen, sub };
