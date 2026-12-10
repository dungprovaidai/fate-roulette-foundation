// Painterly cel-shading primitives (Canvas 2D). Works in browsers and in Node (@napi-rs/canvas) so portraits and
// design sheets are rendered by the exact same code as the live animation. Deterministic: no Math.random / Date.now.
import { DEG, P2, V3, View, add, facing, mul, norm, proj, projDir, V, sub } from './math3';

export type G = CanvasRenderingContext2D;

// ---------------------------------------------------------------- colour
export function rgb(c: string): [number, number, number] {
  if (c[0] === '#') {
    let h = c.slice(1);
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    const n = parseInt(h.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = c.match(/[\d.]+/g);
  return m ? [+m[0], +m[1], +m[2]] : [0, 0, 0];
}
const h2 = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
export const toHex = (r: number, g: number, b: number) => `#${h2(r)}${h2(g)}${h2(b)}`;
export function mix(a: string, b: string, t: number): string {
  const A = rgb(a), B = rgb(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
export const lighten = (c: string, t: number) => mix(c, '#ffffff', t);
export const darken = (c: string, t: number) => mix(c, '#000000', t);
export const rgba = (c: string, a: number) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };

// ---------------------------------------------------------------- materials & light
export interface Mat { base: string; shadow: string; light: string; outline: string; rim?: string }
/** Derive a painterly material: cool violet-leaning shadows, warm lights and a coloured (never black) outline. */
export function M(base: string, o: Partial<Mat> = {}): Mat {
  return {
    base,
    shadow: o.shadow ?? mix(darken(base, 0.5), '#2a1a55', 0.25),
    light: o.light ?? mix(lighten(base, 0.38), '#fff0cf', 0.18),
    outline: o.outline ?? mix(darken(base, 0.74), '#14081c', 0.4),
    rim: o.rim,
  };
}
export interface Light {
  name: string;
  dir: [number, number]; // screen-space unit vector pointing toward the key light
  key: string; fill: string; rim: string; rimDir: [number, number];
  rimK: number; shadowK: number; keyK: number; ambient: string; exposure: number;
}
export interface LightConfig { preset?: 'neutral' | 'cinematic'; angle?: number; rimColor?: string; keyColor?: string; rimStrength?: number; shadowStrength?: number }
const un = (a: number): [number, number] => [Math.cos(a * DEG), -Math.sin(a * DEG)];
export function resolveLight(c: LightConfig = {}): Light {
  const cine = c.preset === 'cinematic';
  const ang = c.angle ?? (cine ? 150 : 115);
  return {
    name: cine ? 'cinematic' : 'neutral',
    dir: un(ang), key: c.keyColor ?? (cine ? '#ffc58a' : '#fff6ea'), fill: cine ? '#3b2f66' : '#8a95b8',
    rim: c.rimColor ?? (cine ? '#55dcff' : '#d3e2ff'), rimDir: un(cine ? 18 : 20),
    rimK: c.rimStrength ?? (cine ? 0.85 : 0.35), shadowK: c.shadowStrength ?? (cine ? 0.88 : 0.58), keyK: cine ? 0.9 : 0.6,
    ambient: cine ? '#1a1030' : '#2b3050', exposure: cine ? 0.92 : 1,
  };
}
export interface Ghost { tint: string; amount: number }
export interface RC {
  g: G; light: Light; view: View; time: number; ghost?: Ghost; lineScale: number;
  c: (col: string) => string;
}
export function makeRC(g: G, light: Light, view: View, time: number, ghost?: Ghost, lineScale = 1): RC {
  const rc: RC = { g, light, view, time, ghost, lineScale, c: (col) => (ghost ? mix(col, ghost.tint, ghost.amount) : col) };
  return rc;
}

// ---------------------------------------------------------------- canvas factory (browser default / node override)
let factory: (w: number, h: number) => any = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
};
export const setCanvasFactory = (f: (w: number, h: number) => any) => { factory = f; };
export const makeCanvas = (w: number, h: number) => factory(w, h);

// ---------------------------------------------------------------- path builders
const mid = (a: P2, b: P2): P2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export function smoothClosed(g: G, P: P2[]) {
  const n = P.length;
  if (n < 3) return;
  const s = mid(P[n - 1], P[0]);
  g.moveTo(s.x, s.y);
  for (let i = 0; i < n; i++) { const m = mid(P[i], P[(i + 1) % n]); g.quadraticCurveTo(P[i].x, P[i].y, m.x, m.y); }
  g.closePath();
}
export function polyPath(g: G, P: P2[]) {
  if (P.length < 2) return;
  g.moveTo(P[0].x, P[0].y);
  for (let i = 1; i < P.length; i++) g.lineTo(P[i].x, P[i].y);
  g.closePath();
}
export function roundPoly(g: G, P0: P2[], r: number) {
  const P: P2[] = [];
  for (const p of P0) { const q = P[P.length - 1]; if (!q || Math.hypot(p.x - q.x, p.y - q.y) > 0.9) P.push(p); }
  while (P.length > 2 && Math.hypot(P[0].x - P[P.length - 1].x, P[0].y - P[P.length - 1].y) <= 0.9) P.pop();
  const n = P.length;
  if (n < 3) return;
  const s = mid(P[n - 1], P[0]);
  g.moveTo(s.x, s.y);
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[(i + 1) % n], c = P[i];
    const rr = Math.min(r, 0.5 * Math.min(Math.hypot(c.x - a.x, c.y - a.y), Math.hypot(c.x - b.x, c.y - b.y)));
    const m = mid(P[i], b);
    g.arcTo(c.x, c.y, m.x, m.y, Math.max(0.01, rr));
  }
  g.closePath();
}
export const openSmooth = (g: G, P: P2[]) => {
  if (P.length < 2) return;
  g.moveTo(P[0].x, P[0].y);
  for (let i = 1; i < P.length - 1; i++) { const m = mid(P[i], P[i + 1]); g.quadraticCurveTo(P[i].x, P[i].y, m.x, m.y); }
  g.lineTo(P[P.length - 1].x, P[P.length - 1].y);
};

/** Catmull-Rom resample of a polyline with per-point radii. */
export function catmull(pts: P2[], w: number[], seg = 4): { p: P2[]; w: number[] } {
  if (pts.length < 3) return { p: pts, w };
  const op: P2[] = [], ow: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      op.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
      ow.push(w[i] + (w[i + 1] - w[i]) * t);
    }
  }
  op.push(pts[pts.length - 1]); ow.push(w[w.length - 1]);
  return { p: op, w: ow };
}
export function ribbonPoly(pts: P2[], w: number[], capS = true, capE = true): P2[] {
  const L: P2[] = [], R: P2[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l;
    L.push({ x: p.x + nx * w[i], y: p.y + ny * w[i] });
    R.push({ x: p.x - nx * w[i], y: p.y - ny * w[i] });
  });
  const out = [...L];
  if (capE) {
    const a = pts[pts.length - 2] ?? pts[0], b = pts[pts.length - 1];
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    out.push({ x: b.x + (dx / l) * w[w.length - 1] * 0.9, y: b.y + (dy / l) * w[w.length - 1] * 0.9 });
  }
  out.push(...R.reverse());
  if (capS) {
    const a = pts[0], b = pts[1] ?? pts[0];
    const dx = a.x - b.x, dy = a.y - b.y, l = Math.hypot(dx, dy) || 1;
    out.push({ x: a.x + (dx / l) * w[0] * 0.9, y: a.y + (dy / l) * w[0] * 0.9 });
  }
  return out;
}
export function hull2(points: P2[]): P2[] {
  const P = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  if (P.length < 3) return P;
  const cr = (o: P2, a: P2, b: P2) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lo: P2[] = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  const up: P2[] = [];
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop();
  return lo.concat(up);
}
export function bounds(P: P2[]) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of P) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { x0, y0, x1, y1, c: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, r: Math.max(2, Math.hypot(x1 - x0, y1 - y0) / 2.6) };
}

// ---------------------------------------------------------------- the cel painter
export interface PaintOpts { c: P2; r: number; th?: number; lw?: number; tex?: 'hatch' | 'none'; shadow?: number; noOutline?: boolean; alpha?: number; hi?: number }
/** Base fill + hard cel shadow + key highlight + rim light + coloured outline for any 2D path. */
export function paint(rc: RC, path: (g: G) => void, m: Mat, o: PaintOpts) {
  const g = rc.g, L = rc.light, r = Math.max(2, o.r);
  const lw = (o.lw ?? Math.max(1, Math.min(4.5, r * 0.07))) * rc.lineScale;
  const base = rc.c(m.base), shadow = rc.c(m.shadow), light = rc.c(m.light), outline = rc.c(m.outline);
  g.save();
  if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  g.beginPath(); path(g);
  const gr = g.createLinearGradient(o.c.x + L.dir[0] * r, o.c.y + L.dir[1] * r, o.c.x - L.dir[0] * r, o.c.y - L.dir[1] * r);
  gr.addColorStop(0, mix(base, light, 0.6 * L.keyK)); gr.addColorStop(0.5, base); gr.addColorStop(1, mix(base, shadow, 0.4));
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  const off = Math.min(r, o.th ?? r) * 0.4 * (o.shadow ?? 1);
  const cres = (dx: number, dy: number) => {
    g.beginPath(); g.rect(o.c.x - r * 8, o.c.y - r * 8, r * 16, r * 16);
    g.translate(dx, dy); path(g); g.translate(-dx, -dy);
  };
  cres(L.dir[0] * off, L.dir[1] * off); g.fillStyle = rgba(shadow, 0.82 * L.shadowK + 0.12); g.fill('evenodd');
  if (o.tex === 'hatch') {
    g.save(); g.clip('evenodd'); g.strokeStyle = rgba(outline, 0.32); g.lineWidth = Math.max(0.7, lw * 0.45);
    const sp = Math.max(3, r * 0.12);
    g.beginPath();
    for (let k = -r * 3; k < r * 3; k += sp) { g.moveTo(o.c.x + k - r * 2, o.c.y + r * 2); g.lineTo(o.c.x + k + r * 2, o.c.y - r * 2); }
    g.stroke(); g.restore();
  }
  cres(-L.dir[0] * off * 0.3, -L.dir[1] * off * 0.3); g.fillStyle = rgba(light, 0.34 * (o.hi ?? 1) * L.keyK); g.fill('evenodd');
  cres(-L.rimDir[0] * off * 0.34, -L.rimDir[1] * off * 0.34); g.fillStyle = rgba(rc.c(m.rim ?? L.rim), 0.62 * L.rimK); g.fill('evenodd');
  g.restore();
  if (!o.noOutline) {
    g.beginPath(); path(g); g.lineWidth = lw; g.strokeStyle = outline; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
  }
  g.restore();
}

// ---------------------------------------------------------------- scene (depth sorted items)
export interface Item { d: number; f: () => void; tag?: string }
export class Scene {
  items: Item[] = [];
  add(d: number, f: () => void, tag?: string) { this.items.push({ d, f, tag }); }
  flush() {
    this.items.sort((a, b) => a.d - b.d);
    const only = (globalThis as any).__only as RegExp | undefined;
    for (const i of this.items) if (!only || only.test(i.tag ?? '')) i.f();
    this.items = [];
  }
}

// ---------------------------------------------------------------- 3D -> painted primitives
export const meanDepth = (pts: V3[], v: View) => pts.reduce((s, p) => s + proj(p, v).d, 0) / Math.max(1, pts.length);

export function ellipsoid(c: V3, ax: V3, ay: V3, az: V3, lat = 5, lon = 10): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= lat; i++) {
    const la = (-90 + (180 * i) / lat) * DEG;
    for (let j = 0; j < lon; j++) {
      const lo = (360 * j / lon) * DEG;
      const x = Math.cos(la) * Math.cos(lo), y = Math.sin(la), z = Math.cos(la) * Math.sin(lo);
      out.push({ x: c.x + ax.x * x + ay.x * y + az.x * z, y: c.y + ax.y * x + ay.y * y + az.y * z, z: c.z + ax.z * x + ay.z * y + az.z * z });
    }
  }
  return out;
}

export interface SolidOpts { round?: number; bias?: number; tex?: 'hatch' | 'none'; lw?: number; shadow?: number; alpha?: number; after?: (bb: ReturnType<typeof bounds>, hull: P2[]) => void; sharp?: boolean }
/** Convex solid from 3D sample points: silhouette = projected hull. Ideal for heads, armour plates, boots, shards. */
export function solid(sc: Scene, rc: RC, pts: V3[], m: Mat, o: SolidOpts = {}) {
  const P = pts.map((p) => proj(p, rc.view));
  const H = hull2(P);
  if (H.length < 3) return;
  const bb = bounds(H);
  const d = P.reduce((s, p) => s + p.d, 0) / P.length + (o.bias ?? 0);
  sc.add(d, () => {
    paint(rc, (g) => (o.sharp ? polyPath(g, H) : o.round ? roundPoly(g, H, o.round) : smoothClosed(g, H)), m, { c: bb.c, r: bb.r, tex: o.tex, lw: o.lw, shadow: o.shadow, alpha: o.alpha });
    o.after?.(bb, H);
  });
}
/** Limb/cloth/hair ribbon through 3D points with per-point radii (world units). */
export function ribbon(sc: Scene, rc: RC, pts: V3[], radii: number[], m: Mat, o: SolidOpts & { seg?: number; caps?: boolean } = {}) {
  const P = pts.map((p) => proj(p, rc.view));
  const w = radii.map((r) => r * rc.view.s);
  const cm = catmull(P, w, o.seg ?? 4);
  const poly = ribbonPoly(cm.p, cm.w, o.caps !== false, o.caps !== false);
  const bb = bounds(poly);
  const d = P.reduce((s, p) => s + p.d, 0) / P.length + (o.bias ?? 0);
  sc.add(d, () => {
    paint(rc, (g) => (o.sharp ? polyPath(g, poly) : smoothClosed(g, poly)), m, { c: bb.c, r: bb.r, th: Math.max(...w) * 1.5, tex: o.tex, lw: o.lw, shadow: o.shadow, alpha: o.alpha });
    o.after?.(bb, poly);
  });
}

// ---- lofts: stacked elliptical rings (torso, robes, cloaks, skirts)
export interface Ring { c: V3; ax: V3; az: V3 } // ax = half-width vector (right), az = half-depth vector (forward)
export const ringPoint = (r: Ring, thDeg: number, k = 1): V3 => {
  const t = thDeg * DEG;
  return add(r.c, add(mul(r.az, Math.cos(t) * k), mul(r.ax, Math.sin(t) * k)));
};
export const lerpRing = (a: Ring, b: Ring, t: number): Ring => ({
  c: { x: a.c.x + (b.c.x - a.c.x) * t, y: a.c.y + (b.c.y - a.c.y) * t, z: a.c.z + (b.c.z - a.c.z) * t },
  ax: { x: a.ax.x + (b.ax.x - a.ax.x) * t, y: a.ax.y + (b.ax.y - a.ax.y) * t, z: a.ax.z + (b.ax.z - a.ax.z) * t },
  az: { x: a.az.x + (b.az.x - a.az.x) * t, y: a.az.y + (b.az.y - a.az.y) * t, z: a.az.z + (b.az.z - a.az.z) * t },
});
export function ringAt(rings: Ring[], t: number): Ring {
  const f = Math.min(rings.length - 1.0001, Math.max(0, t * (rings.length - 1)));
  const i = Math.floor(f);
  return lerpRing(rings[i], rings[i + 1], f - i);
}
export function loftOutline(rc: RC, rings: Ring[]): P2[] {
  const C = rings.map((r) => proj(r.c, rc.view));
  const a = C[0], b = C[C.length - 1];
  let dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  const nx = -dy, ny = dx;
  const Ls: P2[] = [], Rs: P2[] = [];
  for (const r of rings) {
    let lo = 1e9, hi = -1e9, lp: P2 = { x: 0, y: 0 }, hp: P2 = { x: 0, y: 0 };
    for (let k = 0; k < 16; k++) {
      const p = proj(ringPoint(r, k * 22.5), rc.view);
      const s = p.x * nx + p.y * ny;
      if (s < lo) { lo = s; lp = p; }
      if (s > hi) { hi = s; hp = p; }
    }
    Ls.push(lp); Rs.push(hp);
  }
  return [...Ls, ...Rs.reverse()];
}
export interface LoftOpts extends SolidOpts { decals?: (bb: ReturnType<typeof bounds>) => void }
export function loft(sc: Scene, rc: RC, rings: Ring[], m: Mat, o: LoftOpts = {}) {
  const poly = loftOutline(rc, rings);
  const bb = bounds(poly);
  const d = rings.reduce((s, r) => s + proj(r.c, rc.view).d, 0) / rings.length + (o.bias ?? 0);
  sc.add(d, () => {
    paint(rc, (g) => (o.sharp ? polyPath(g, poly) : smoothClosed(g, poly)), m, { c: bb.c, r: bb.r, th: (bb.x1 - bb.x0) * 0.5, tex: o.tex, lw: o.lw, shadow: o.shadow, alpha: o.alpha });
    o.decals?.(bb);
    o.after?.(bb, poly);
  });
}
/** Curve on a loft surface, [t along rings 0..1, theta deg (0 = front, 90 = right)] pairs, sampled & subdivided. */
export function loftCurve(rc: RC, rings: Ring[], keys: [number, number][], k = 1.02, sub = 6): { p: P2; vis: boolean }[] {
  const out: { p: P2; vis: boolean }[] = [];
  for (let i = 0; i < keys.length - 1; i++) {
    for (let s = 0; s < sub; s++) {
      const u = s / sub;
      const t = keys[i][0] + (keys[i + 1][0] - keys[i][0]) * u;
      const th = keys[i][1] + (keys[i + 1][1] - keys[i][1]) * u;
      const r = ringAt(rings, t);
      const pt = ringPoint(r, th, k);
      const n = norm(add(mul(r.az, Math.cos(th * DEG) / (dotSelf(r.az) || 1)), mul(r.ax, Math.sin(th * DEG) / (dotSelf(r.ax) || 1))));
      out.push({ p: proj(pt, rc.view), vis: facing(n, rc.view) > 0.02 });
    }
  }
  const last = keys[keys.length - 1];
  const r = ringAt(rings, last[0]);
  const n = norm(add(mul(r.az, Math.cos(last[1] * DEG)), mul(r.ax, Math.sin(last[1] * DEG))));
  out.push({ p: proj(ringPoint(r, last[1], k), rc.view), vis: facing(n, rc.view) > 0.02 });
  return out;
}
const dotSelf = (a: V3) => a.x * a.x + a.y * a.y + a.z * a.z;
export function strokeCurve(rc: RC, cv: { p: P2; vis: boolean }[], color: string, width: number, alpha = 1) {
  const g = rc.g;
  g.save(); g.strokeStyle = rc.c(color); g.globalAlpha *= alpha; g.lineWidth = width * rc.lineScale; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  let pen = false;
  for (let i = 0; i < cv.length; i++) {
    if (cv[i].vis) { if (!pen) { g.moveTo(cv[i].p.x, cv[i].p.y); pen = true; } else g.lineTo(cv[i].p.x, cv[i].p.y); } else pen = false;
  }
  g.stroke(); g.restore();
}
/** filled band between two curves on the same loft (belts, sashes, straps). */
export function bandCurve(rc: RC, a: { p: P2; vis: boolean }[], b: { p: P2; vis: boolean }[], m: Mat) {
  const g = rc.g;
  let i = 0;
  while (i < a.length) {
    if (!(a[i].vis && b[i].vis)) { i++; continue; }
    let j = i;
    while (j + 1 < a.length && a[j + 1].vis && b[j + 1].vis) j++;
    if (j > i) {
      const poly = [...a.slice(i, j + 1).map((x) => x.p), ...b.slice(i, j + 1).map((x) => x.p).reverse()];
      const bb = bounds(poly);
      paint(rc, (gg) => polyPath(gg, poly), m, { c: bb.c, r: bb.r, lw: 1.4 });
    }
    i = j + 1;
  }
  void g;
}

// ---------------------------------------------------------------- misc drawing helpers
export function glow(g: G, x: number, y: number, r: number, color: string, a = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(color, a)); gr.addColorStop(0.35, rgba(color, a * 0.45)); gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
export function line(g: G, a: P2, b: P2, color: string, w: number, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.restore();
}
export { proj, projDir, V, sub };
