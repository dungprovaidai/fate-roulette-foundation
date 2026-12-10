// 2.5D procedural renderer: 3D skeleton/cloth geometry -> orthographic projection -> depth-sorted cel-shaded SVG.
// Pure function of its inputs (deterministic, no wall-clock, no randomness).
import React from 'react';
import { DEG, TAU, V3, M3, add, ap, basisY, clamp, cross, dot, len, mul, norm, sub } from './math';

// ------------------------------------------------------------------ colour
const rgbCache = new Map<string, V3>();
const toRgb = (h: string): V3 => {
  let r = rgbCache.get(h);
  if (!r) {
    const n = parseInt(h.slice(1, 7), 16);
    r = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    rgbCache.set(h, r);
  }
  return r;
};
const hx = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
export const mix = (a: string, b: string, t: number): string => {
  const x = toRgb(a), y = toRgb(b);
  return '#' + hx(x[0] + (y[0] - x[0]) * t) + hx(x[1] + (y[1] - x[1]) * t) + hx(x[2] + (y[2] - x[2]) * t);
};
export const lighten = (c: string, t: number) => mix(c, '#ffffff', t);
export const darken = (c: string, t: number) => mix(c, '#000000', t);

// ------------------------------------------------------------------ lighting & materials
export interface Lighting {
  id: string;
  /** direction TOWARD the light in view space: x right, y up, z toward camera */
  dir: V3;
  key: string;
  shadow: string;
  rim: string;
  rimAmt: number;
  ambient: number;
  contrast: number;
}
export const LIGHTING: Record<string, Lighting> = {
  neutral: { id: 'neutral', dir: norm([-0.45, 0.55, 0.7]), key: '#fff3e6', shadow: '#3b3a58', rim: '#cfe2ff', rimAmt: 0.0, ambient: 0.38, contrast: 0.8 },
  cinematic: { id: 'cinematic', dir: norm([0.66, 0.4, 0.5]), key: '#ffb98c', shadow: '#150c2c', rim: '#4fd8ff', rimAmt: 1, ambient: 0.12, contrast: 1.15 },
  moonlit: { id: 'moonlit', dir: norm([-0.55, 0.65, 0.35]), key: '#a9c7ff', shadow: '#0c1030', rim: '#b8ffe8', rimAmt: 1, ambient: 0.16, contrast: 1.05 },
};
export interface Mat {
  c: string; // base
  o?: string; // outline
  hi?: string;
  sh?: string;
  flat?: boolean; // skin-like: only two tones
  glow?: boolean;
}
export const M = (c: string, extra: Partial<Mat> = {}): Mat => ({ c, ...extra });
interface Tones { hi: string; mid: string; sh: string; deep: string; rim: string; out: string }
const toneCache = new Map<string, Tones>();
export function tones(m: Mat, L: Lighting): Tones {
  const k = `${m.c}|${m.hi}|${m.sh}|${m.o}|${m.flat ? 1 : 0}|${L.id}`;
  let t = toneCache.get(k);
  if (t) return t;
  const mid = mix(m.c, L.key, 0.1 * L.contrast);
  const sh = m.sh ?? mix(mix(darken(m.c, 0.22 * L.contrast), L.shadow, 0.42), mid, L.ambient * 0.45);
  const hi = m.hi ?? mix(lighten(m.c, 0.17 * L.contrast), L.key, 0.28);
  const deep = mix(darken(sh, 0.32), L.shadow, 0.5);
  t = {
    hi: m.flat ? mid : hi,
    mid,
    sh,
    deep: m.flat ? sh : deep,
    rim: mix(mid, L.rim, 0.5),
    out: m.o ?? mix(darken(m.c, 0.68), L.shadow, 0.55),
  };
  toneCache.set(k, t);
  return t;
}
export const toneLevel = (nv: V3, L: Lighting): 0 | 1 | 2 | 3 | 4 => {
  const ndl = dot(nv, L.dir);
  if (L.rimAmt > 0 && ndl < 0.2 && nv[2] < 0.3 && nv[2] > -0.1 && nv[0] * -Math.sign(L.dir[0] || 1) > 0.8) return 4;
  return ndl > 0.4 ? 3 : ndl > -0.08 ? 2 : ndl > -0.6 ? 1 : 0;
};
const pick = (t: Tones, lv: number) => (lv === 4 ? t.rim : lv === 3 ? t.hi : lv === 2 ? t.mid : lv === 1 ? t.sh : t.deep);

// ------------------------------------------------------------------ camera
export class Cam {
  cy: number; sy: number; cp: number; sp: number;
  constructor(public yawDeg: number, public pitchDeg: number) {
    this.cy = Math.cos(yawDeg * DEG); this.sy = Math.sin(yawDeg * DEG);
    this.cp = Math.cos(pitchDeg * DEG); this.sp = Math.sin(pitchDeg * DEG);
  }
  /** character space -> [screen x, screen y (down), depth (+ = toward camera)] */
  p(v: V3): V3 {
    const x = v[0] * this.cy + v[2] * this.sy;
    const d = -v[0] * this.sy + v[2] * this.cy;
    return [x, -v[1] * this.cp + d * this.sp, d];
  }
  /** rotate a direction into view space (x right, y up, z toward camera) */
  dir(v: V3): V3 {
    return [v[0] * this.cy + v[2] * this.sy, v[1], -v[0] * this.sy + v[2] * this.cy];
  }
}

// ------------------------------------------------------------------ geometry types
export interface Ring { c: V3; m: M3; rx: number; rz: number }
export interface LatheOpts {
  mat: Mat;
  bands?: (Mat | undefined)[];
  seg?: number;
  ow?: number;
  twoSided?: boolean;
  bias?: number;
  depth?: number;
  k?: (ring: number, a: number) => number;
  deform?: (p: V3, ring: number, seg: number) => V3;
  skip?: (ring: number, seg: number) => boolean;
}
const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
const P2 = (p: V3) => `${f1(p[0])},${f1(p[1])}`;

export interface Capsule { a: V3; b: V3; r: number }
/** push a point out of capsules (cloth/hair collision) */
export function pushOut(p: V3, caps: Capsule[], margin = 1): V3 {
  let q = p;
  for (const c of caps) {
    const ab = sub(c.b, c.a);
    const l2 = dot(ab, ab) || 1;
    const t = clamp(dot(sub(q, c.a), ab) / l2);
    const cp = add(c.a, mul(ab, t));
    const d = sub(q, cp);
    const dl = len(d);
    const rr = c.r + margin;
    if (dl < rr) q = add(cp, mul(dl > 1e-4 ? mul(d, 1 / dl) : [0, 0, 1], rr));
  }
  return q;
}

export class Scene {
  items: { d: number; i: number; node: React.ReactNode }[] = [];
  defs: React.ReactNode[] = [];
  n = 0;
  lx: number; ly: number;
  constructor(public cam: Cam, public L: Lighting, public uid: string) {
    const l = Math.hypot(L.dir[0], L.dir[1]) || 1;
    this.lx = L.dir[0] / l; this.ly = -L.dir[1] / l; // screen-space light direction (y down)
  }
  add(d: number, node: React.ReactNode) { this.items.push({ d, i: this.items.length, node }); }
  id(name: string) { return `${this.uid}-${name}${this.n++}`; }
  render(): React.ReactNode[] {
    const s = [...this.items].sort((a, b) => a.d - b.d || a.i - b.i);
    const lim = Number((globalThis as any).process?.env?.MAXITEMS ?? 1e9); const skp = Number((globalThis as any).process?.env?.SKIPITEM ?? -1);
    return [<defs key="defs">{this.defs}</defs>, ...s.slice(0, lim).filter((_, i) => i !== skp).map((it) => <g key={it.i}>{it.node}</g>)];
  }

  // ---------------------------------------------------------------- lathe (torso, limbs, robes, skirts, head masses)
  lathe(rings: Ring[], o: LatheOpts) {
    const seg = o.seg ?? 12;
    const { cam, L } = this;
    const pts: V3[][] = rings.map((r, i) => {
      const row: V3[] = [];
      for (let j = 0; j < seg; j++) {
        const a = (j / seg) * TAU;
        const k = o.k ? o.k(i, a) : 1;
        let p = add(r.c, ap(r.m, [r.rx * k * Math.sin(a), 0, r.rz * k * Math.cos(a)]));
        if (o.deform) p = o.deform(p, i, j);
        row.push(p);
      }
      return row;
    });
    const pr = pts.map((row) => row.map((p) => cam.p(p)));
    const matIdx = new Map<Mat, number>();
    const groups = new Map<string, { d: string; fill: string }>();
    let outline = '';
    let dsum = 0;
    rings.forEach((r) => (dsum += cam.p(r.c)[2]));
    const back: { d: string; fill: string }[] = [];
    for (let i = 0; i < rings.length - 1; i++) {
      const mat = o.bands?.[i] ?? o.mat;
      if (!matIdx.has(mat)) matIdx.set(mat, matIdx.size);
      const T = tones(mat, L);
      for (let j = 0; j < seg; j++) {
        if (o.skip && o.skip(i, j)) continue;
        const j2 = (j + 1) % seg;
        const p00 = pts[i][j], p01 = pts[i][j2], p10 = pts[i + 1][j], p11 = pts[i + 1][j2];
        const tt = sub(p01, p00);
        const uu = sub(add(p10, p11), add(p00, p01));
        let n = cross(tt, uu);
        const nl = len(n);
        if (nl < 1e-6) continue;
        n = mul(n, 1 / nl);
        const radial = sub(mul(add(add(p00, p01), add(p10, p11)), 0.25), mul(add(rings[i].c, rings[i + 1].c), 0.5));
        if (dot(n, radial) < 0) n = mul(n, -1);
        const nv = cam.dir(n);
        const q = pr[i][j], q2 = pr[i][j2], q3 = pr[i + 1][j2], q4 = pr[i + 1][j];
        const d = `M${P2(q)}L${P2(q2)}L${P2(q3)}L${P2(q4)}Z`;
        if (nv[2] < -0.02) {
          if (o.twoSided) back.push({ d, fill: T.deep });
          continue;
        }
        const lv = toneLevel(nv, L);
        const key = `${matIdx.get(mat)}-${lv}`;
        const g = groups.get(key);
        if (g) g.d += d;
        else groups.set(key, { d, fill: pick(T, lv) });
        outline += d;
      }
    }
    const ot = tones(o.bands?.find((b) => b) ?? o.mat, L).out;
    const ow = o.ow ?? 1.1;
    const node = (
      <g strokeLinejoin="round">
        {back.map((b, i) => <path key={'b' + i} d={b.d} fill={b.fill} stroke={b.fill} strokeWidth={0.6} />)}
        <path d={outline} fill={ot} stroke={ot} strokeWidth={ow * 2} />
        {[...groups.values()].map((g, i) => <path key={i} d={g.d} fill={g.fill} stroke={g.fill} strokeWidth={0.7} />)}
      </g>
    );
    this.add((o.depth ?? dsum / rings.length) + (o.bias ?? 0), node);
  }

  /** tapered limb between two joints */
  limb(a: V3, b: V3, r0: number, r1: number, mat: Mat, o: Partial<LatheOpts> & { bulge?: number; hint?: V3; bandsAt?: number[] } = {}) {
    const dir = sub(b, a);
    const m = basisY(dir, o.hint);
    const bu = o.bulge ?? 0.08;
    const rm = (r0 + r1) / 2 * (1 + bu);
    const at = (t: number): V3 => add(a, mul(dir, t));
    const rings: Ring[] = [
      { c: at(0), m, rx: r0 * 0.8, rz: r0 * 0.8 },
      { c: at(0.07), m, rx: r0, rz: r0 },
      { c: at(0.45), m, rx: rm, rz: rm },
      { c: at(0.93), m, rx: r1, rz: r1 },
      { c: at(1), m, rx: r1 * 0.82, rz: r1 * 0.82 },
    ];
    this.lathe(rings, { seg: 8, ...o, mat });
  }

  /** camera-facing ribbon along a 3D polyline (hair locks, cords, scarves, tails, tentacle strands) */
  tube(pts: V3[], w: number | number[], mat: Mat, o: { ow?: number; bias?: number; hl?: number; depth?: number; shade?: boolean } = {}) {
    const { cam, L } = this;
    const sp = pts.map((p) => cam.p(p));
    const ws = pts.map((_, i) => (typeof w === 'number' ? w : w[Math.min(i, w.length - 1)]));
    const T = tones(mat, L);
    const nrm = (i: number): [number, number] => {
      const a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      return [-dy / l, dx / l];
    };
    const mid = nrm(Math.floor(sp.length / 2));
    const side = mid[0] * this.lx + mid[1] * this.ly >= 0 ? 1 : -1;
    const ribbon = (off: number, wf: number) => {
      const left: V3[] = [], right: V3[] = [];
      sp.forEach((p, i) => {
        const [nx, ny] = nrm(i);
        const c = [p[0] + nx * ws[i] * off * side, p[1] + ny * ws[i] * off * side];
        left.push([c[0] + nx * ws[i] * wf, c[1] + ny * ws[i] * wf, 0]);
        right.push([c[0] - nx * ws[i] * wf, c[1] - ny * ws[i] * wf, 0]);
      });
      const sm = (a: V3[]) => {
        let d = `M${P2(a[0])}`;
        for (let i = 1; i < a.length - 1; i++) d += `Q${P2(a[i])} ${f1((a[i][0] + a[i + 1][0]) / 2)},${f1((a[i][1] + a[i + 1][1]) / 2)}`;
        return d + `L${P2(a[a.length - 1])}`;
      };
      const r = sm([...right].reverse());
      return sm(left) + 'L' + r.slice(1) + 'Z';
    };
    const ow = o.ow ?? 0.9;
    const outl = ribbon(0, 1);
    const d = (sp.reduce((s, p) => s + p[2], 0) / sp.length) + (o.bias ?? 0);
    this.add(o.depth ?? d, (
      <g strokeLinejoin="round">
        <path d={outl} fill={T.out} stroke={T.out} strokeWidth={ow * 2} />
        <path d={outl} fill={T.mid} />
        {o.shade !== false && <path d={ribbon(-0.52, 0.46)} fill={T.sh} />}
        {(o.hl ?? 1) > 0 && <path d={ribbon(0.46, 0.3 * (o.hl ?? 1))} fill={T.hi} />}
      </g>
    ));
  }

  /** flat 3D polygon (cloth panels, blade plates, flaps) */
  poly(pts: V3[], mat: Mat, o: { n?: V3; ow?: number; bias?: number; twoSided?: boolean; tone?: number; fill?: string; depth?: number } = {}) {
    const { cam, L } = this;
    const sp = pts.map((p) => cam.p(p));
    let n = o.n ?? cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
    n = norm(n);
    let nv = cam.dir(n);
    if (nv[2] < 0) {
      if (!o.twoSided) return;
      nv = mul(nv, -1);
    }
    const T = tones(mat, L);
    const lv = o.tone ?? toneLevel(nv, L);
    const fill = o.fill ?? pick(T, lv);
    const d = 'M' + sp.map(P2).join('L') + 'Z';
    this.add((o.depth ?? sp.reduce((s, p) => s + p[2], 0) / sp.length) + (o.bias ?? 0), (
      <path d={d} fill={fill} stroke={T.out} strokeWidth={o.ow ?? 1} strokeLinejoin="round" />
    ));
  }

  /** shaded sphere / ellipsoid sprite (knuckles, bells, beads, knots, joints) */
  blob(c: V3, r: number | [number, number], mat: Mat, o: { rot?: number; ow?: number; bias?: number; depth?: number } = {}) {
    const [px, py, pd] = this.cam.p(c);
    const rx = typeof r === 'number' ? r : r[0];
    const ry = typeof r === 'number' ? r : r[1];
    const T = tones(mat, this.L);
    const lx = this.lx, ly = this.ly;
    const tr = o.rot ? `rotate(${o.rot} ${f1(px)} ${f1(py)})` : undefined;
    this.add((o.depth ?? pd) + (o.bias ?? 0), (
      <g transform={tr}>
        <ellipse cx={f1(px)} cy={f1(py)} rx={rx} ry={ry} fill={T.sh} stroke={T.out} strokeWidth={o.ow ?? 1} />
        <ellipse cx={f1(px + lx * rx * 0.14)} cy={f1(py + ly * ry * 0.14)} rx={rx * 0.84} ry={ry * 0.84} fill={T.mid} />
        <ellipse cx={f1(px + lx * rx * 0.4)} cy={f1(py + ly * ry * 0.4)} rx={rx * 0.36} ry={ry * 0.36} fill={T.hi} />
      </g>
    ));
  }

  /**
   * A flat drawing placed on a 3D surface. Children are authored in a local y-DOWN frame (units = px);
   * `tu` points local +x, `tv` points local +y (down) in character space; `n` is the surface normal.
   */
  decal(o: V3, tu: V3, tv: V3, n: V3, children: React.ReactNode, opt: { bias?: number; minFacing?: number; fade?: number } = {}) {
    const { cam } = this;
    const nv = cam.dir(norm(n));
    const minF = opt.minFacing ?? 0.04;
    if (nv[2] < minF) return;
    const s = cam.p(o), u = cam.p(add(o, tu)), v = cam.p(add(o, tv));
    const a = u[0] - s[0], b = u[1] - s[1], c = v[0] - s[0], d = v[1] - s[1];
    const op = clamp((nv[2] - minF) / (opt.fade ?? 0.3));
    this.add(s[2] + (opt.bias ?? 0.5), <g transform={`matrix(${a.toFixed(4)} ${b.toFixed(4)} ${c.toFixed(4)} ${d.toFixed(4)} ${f1(s[0])} ${f1(s[1])})`} opacity={op}>{children}</g>);
  }

  /** polyline stroke on a 3D curve (hairline scars, stitches, sword-edge glints) — only visible run is drawn */
  stroke3(pts: V3[], color: string, width: number, o: { bias?: number; normals?: V3[]; opacity?: number; dash?: string; cap?: 'round' | 'butt' } = {}) {
    const sp = pts.map((p) => this.cam.p(p));
    let d = '';
    let pen = false;
    pts.forEach((_, i) => {
      const vis = o.normals ? this.cam.dir(o.normals[i])[2] > 0.02 : true;
      if (!vis) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${P2(sp[i])}`;
      pen = true;
    });
    if (!d) return;
    const dm = sp.reduce((s, p) => s + p[2], 0) / sp.length;
    this.add(dm + (o.bias ?? 0.5), <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap={o.cap ?? 'round'} strokeLinejoin="round" opacity={o.opacity ?? 1} strokeDasharray={o.dash} />);
  }

  /** filled band wrapped on a surface; pairs of curves (upper/lower) with per-point normals, only visible run is drawn */
  band(upper: V3[], lower: V3[], normals: V3[], mat: Mat, o: { bias?: number; ow?: number; tone?: number; fill?: string } = {}) {
    const { cam, L } = this;
    const vis = normals.map((n) => cam.dir(n)[2] > 0.0);
    const su = upper.map((p) => cam.p(p)), sl = lower.map((p) => cam.p(p));
    const T = tones(mat, L);
    let i = 0;
    const nn = upper.length;
    while (i < nn) {
      if (!vis[i]) { i++; continue; }
      let j = i;
      while (j + 1 < nn && vis[j + 1]) j++;
      if (j > i) {
        const top = su.slice(i, j + 1).map(P2).join('L');
        const bot = sl.slice(i, j + 1).reverse().map(P2).join('L');
        const mid = normals[Math.floor((i + j) / 2)];
        const lv = o.tone ?? toneLevel(cam.dir(mid), L);
        const dm = su.slice(i, j + 1).reduce((s, p) => s + p[2], 0) / (j - i + 1);
        this.add(dm + (o.bias ?? 0.6), <path d={`M${top}L${bot}Z`} fill={o.fill ?? pick(T, lv)} stroke={T.out} strokeWidth={o.ow ?? 0.9} strokeLinejoin="round" />);
      }
      i = j + 1;
    }
  }
}

/** circle-section rings along a polyline with a shared frame hint (for strands/limbs) */
export function ringsAlong(pts: V3[], radii: number[], hint: V3 = [0, 0, 1]): Ring[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    return { c: p, m: basisY(sub(b, a), hint), rx: radii[i], rz: radii[i] };
  });
}
