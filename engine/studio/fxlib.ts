// Procedural VFX primitives shared by all signature abilities. Pure functions of (time, seed): deterministic.
import { G, glow, rgba, mix, lighten } from './paint';
import { P2, V3 } from './math3';
import { rng, noise1 } from '../core/math';
import type { Evaluated, FxCtx } from './character';

export const additive = (g: G, fn: () => void) => { g.save(); g.globalCompositeOperation = 'lighter'; fn(); g.restore(); };
const TAU = Math.PI * 2;
export const sstep = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function bolt(a: P2, b: P2, seed: number, jag = 0.1, seg = 12): P2[] {
  const r = rng(seed);
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const pts: P2[] = [a];
  for (let i = 1; i < seg; i++) { const t = i / seg, o = (r() - 0.5) * 2 * jag * l * Math.sin(Math.PI * t); pts.push({ x: a.x + dx * t + nx * o, y: a.y + dy * t + ny * o }); }
  pts.push(b);
  return pts;
}
export function lightning(g: G, a: P2, b: P2, seed: number, color: string, w = 2, jag = 0.12, branches = 2, alpha = 1) {
  additive(g, () => {
    const draw = (pts: P2[], ww: number, al: number) => {
      for (const [mul, a2, col] of [[4, 0.14, color], [1.8, 0.4, color], [0.7, 0.95, '#ffffff']] as [number, number, string][]) {
        g.strokeStyle = rgba(col, a2 * al * alpha); g.lineWidth = ww * mul; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
      }
    };
    const main = bolt(a, b, seed, jag);
    draw(main, w, 1);
    const r = rng(seed + 99);
    for (let k = 0; k < branches; k++) {
      const i = 2 + Math.floor(r() * (main.length - 4)), p = main[i];
      const ang = Math.atan2(b.y - a.y, b.x - a.x) + (r() - 0.5) * 1.6, L = Math.hypot(b.x - a.x, b.y - a.y) * (0.14 + r() * 0.18);
      draw(bolt(p, { x: p.x + Math.cos(ang) * L, y: p.y + Math.sin(ang) * L }, seed + 11 * k, jag, 6), w * 0.6, 0.7);
    }
  });
}
export function sparks(g: G, x: number, y: number, n: number, seed: number, p: number, spread: number, grav: number, color: string, size = 2, alpha = 1) {
  const r = rng(seed);
  additive(g, () => {
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, sp = (0.35 + r() * 0.65) * spread, life = 0.45 + r() * 0.55;
      const q = Math.min(1, p / life);
      if (p <= 0 || q >= 1) continue;
      const px = x + Math.cos(a) * sp * q, py = y + Math.sin(a) * sp * q + grav * q * q;
      const vx = Math.cos(a) * sp * 0.08, vy = Math.sin(a) * sp * 0.08 + grav * q * 0.16;
      g.strokeStyle = rgba(i % 3 ? color : '#ffffff', (1 - q) * alpha); g.lineWidth = size * (1 - q * 0.6); g.lineCap = 'round';
      g.beginPath(); g.moveTo(px, py); g.lineTo(px - vx, py - vy); g.stroke();
    }
  });
}
/** one licking flame tongue from (x,y) in direction ang (rad). */
export function flame(g: G, x: number, y: number, ang: number, len: number, w: number, t: number, seed: number, outer: string, inner: string, alpha = 1) {
  const N = 9, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
  const build = (k: number, wk: number) => {
    const L: P2[] = [], R: P2[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const sway = noise1(t * 2.6 + seed * 3.1 + u * 2.2, seed) * len * 0.3 * u * u;
      const cx = x + dx * len * k * u + nx * sway, cy = y + dy * len * k * u + ny * sway;
      const ww = w * wk * Math.pow(1 - u, 0.85) * (0.85 + 0.15 * Math.sin(t * 9 + seed + u * 5));
      L.push({ x: cx + nx * ww, y: cy + ny * ww }); R.push({ x: cx - nx * ww, y: cy - ny * ww });
    }
    return [...L, ...R.reverse()];
  };
  additive(g, () => {
    for (const [k, wk, col, a] of [[1, 1, outer, 0.5], [0.62, 0.55, inner, 0.85]] as [number, number, string, number][]) {
      const poly = build(k, wk);
      g.beginPath(); poly.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath();
      const gr = g.createLinearGradient(x, y, x + dx * len * k, y + dy * len * k);
      gr.addColorStop(0, rgba(col, a * alpha)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.fill();
    }
  });
}
export function auraFlames(g: G, cx: number, cy: number, rx: number, ry: number, n: number, t: number, seed: number, outer: string, inner: string, h: number, alpha = 1, ang = -Math.PI / 2) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.3;
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    flame(g, x, y, ang + (r() - 0.5) * 0.5, h * (0.5 + r() * 0.7), h * (0.1 + r() * 0.08), t, seed + i, outer, inner, alpha);
  }
}
/** rune circle on the ground plane: rx horizontal radius, ry vertical radius (perspective flattening). */
export function sigil(g: G, cx: number, cy: number, rx: number, ry: number, rot: number, color: string, alpha = 1, o: { rings?: number; ticks?: number; star?: [number, number]; glyphs?: number; w?: number; seed?: number } = {}) {
  const w = o.w ?? Math.max(1.2, rx * 0.012);
  additive(g, () => {
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.rotate(rot);
    g.strokeStyle = rgba(color, alpha); g.fillStyle = rgba(color, alpha * 0.9); g.lineCap = 'round'; g.lineJoin = 'round';
    const rings = o.rings ?? 3;
    for (let i = 0; i < rings; i++) { g.lineWidth = w * (i === 0 ? 1.8 : 1); g.beginPath(); g.arc(0, 0, rx * (1 - i * 0.14), 0, TAU); g.stroke(); }
    const tk = o.ticks ?? 48;
    g.lineWidth = w * 0.8; g.beginPath();
    for (let i = 0; i < tk; i++) { const a = (i / tk) * TAU, l = i % 4 === 0 ? 0.075 : 0.035; g.moveTo(Math.cos(a) * rx * (1 - rings * 0.14 + 0.02), Math.sin(a) * rx * (1 - rings * 0.14 + 0.02)); g.lineTo(Math.cos(a) * rx * (1 - rings * 0.14 + 0.02 + l), Math.sin(a) * rx * (1 - rings * 0.14 + 0.02 + l)); }
    g.stroke();
    if (o.star) { const [n, k] = o.star, rr = rx * (1 - rings * 0.14 - 0.02); g.lineWidth = w; g.beginPath(); for (let i = 0; i <= n; i++) { const a = ((i * k) / n) * TAU - Math.PI / 2; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
    const gl = o.glyphs ?? 12, rr = new (rng as any)(o.seed ?? 5) as unknown as () => number;
    const rg = rng(o.seed ?? 5);
    void rr;
    for (let i = 0; i < gl; i++) {
      const a = (i / gl) * TAU, rad = rx * (1 - 0.07 - (rings - 1) * 0.07), s = rx * 0.035;
      g.save(); g.translate(Math.cos(a) * rad, Math.sin(a) * rad); g.rotate(a + Math.PI / 2); g.lineWidth = w * 0.9; g.beginPath();
      const k = Math.floor(rg() * 4);
      if (k === 0) { g.moveTo(-s, -s); g.lineTo(s, s); g.moveTo(s, -s); g.lineTo(-s, s); } else if (k === 1) { g.moveTo(0, -s * 1.3); g.lineTo(0, s * 1.3); g.moveTo(-s, 0); g.lineTo(s, 0); } else if (k === 2) { g.arc(0, 0, s, 0, TAU); } else { g.moveTo(-s, s); g.lineTo(0, -s * 1.2); g.lineTo(s, s); }
      g.stroke(); g.restore();
    }
    g.restore();
  });
}
export function speedLines(g: G, cx: number, cy: number, ang: number, n: number, len: number, spread: number, seed: number, t: number, color: string, alpha = 1) {
  const r = rng(seed), dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
  additive(g, () => {
    for (let i = 0; i < n; i++) {
      const off = (r() - 0.5) * spread, ph = (r() + t * (0.9 + r() * 1.3)) % 1, L = len * (0.4 + r() * 0.6);
      const x = cx + nx * off - dx * (ph - 0.5) * len * 2.2, y = cy + ny * off - dy * (ph - 0.5) * len * 2.2;
      const gr = g.createLinearGradient(x - dx * L, y - dy * L, x, y);
      gr.addColorStop(0, rgba(color, 0)); gr.addColorStop(1, rgba(color, alpha * (0.2 + 0.5 * r())));
      g.strokeStyle = gr; g.lineWidth = 1 + r() * 2.2; g.beginPath(); g.moveTo(x - dx * L, y - dy * L); g.lineTo(x, y); g.stroke();
    }
  });
}
export function ringWave(g: G, cx: number, cy: number, rx: number, ry: number, p: number, color: string, w = 4, alpha = 1) {
  if (p <= 0 || p >= 1) return;
  additive(g, () => { g.strokeStyle = rgba(color, (1 - p) * alpha); g.lineWidth = w * (1 - p * 0.7); g.beginPath(); g.ellipse(cx, cy, rx * p, ry * p, 0, 0, TAU); g.stroke(); g.strokeStyle = rgba('#ffffff', (1 - p) * alpha * 0.5); g.lineWidth = w * 0.3; g.stroke(); });
}
export function motes(g: G, cx: number, cy: number, rx: number, ry: number, n: number, seed: number, t: number, color: string, size = 2, rise = 30, alpha = 1) {
  const r = rng(seed);
  additive(g, () => {
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = Math.sqrt(r()), ph = (r() + t * (0.12 + r() * 0.2)) % 1;
      const x = cx + Math.cos(a) * rx * d + Math.sin(t * 2 + i) * 4, y = cy + Math.sin(a) * ry * d - ph * rise;
      glow(g, x, y, size * (2 + r() * 2), color, alpha * Math.sin(ph * Math.PI) * 0.8);
    }
  });
}
/** swoosh following a weapon tip (or any socket) through the last `span` seconds of the actual animation */
export function pathTrail(c: FxCtx, pointOf: (ev: Evaluated) => V3, span: number, n: number, color: string, w: number, alpha = 1, core = '#ffffff') {
  const P: P2[] = [];
  for (let i = 0; i <= n; i++) P.push(c.screen(pointOf(c.at(-(span * i) / n))));
  const ws = P.map((_, i) => w * Math.pow(1 - i / (n + 1), 1.2));
  const L: P2[] = [], R: P2[] = [];
  P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)]; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; L.push({ x: p.x - (dy / l) * ws[i], y: p.y + (dx / l) * ws[i] }); R.push({ x: p.x + (dy / l) * ws[i], y: p.y - (dx / l) * ws[i] }); });
  const g = c.g;
  additive(g, () => {
    for (const [k, col, a] of [[1, color, 0.5], [0.4, core, 0.8]] as [number, string, number][]) {
      g.beginPath(); P.forEach((p, i) => { const q = { x: p.x + (L[i].x - p.x) * k, y: p.y + (L[i].y - p.y) * k }; i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); });
      for (let i = n; i >= 0; i--) g.lineTo(P[i].x + (R[i].x - P[i].x) * k, P[i].y + (R[i].y - P[i].y) * k);
      g.closePath(); const gr = g.createLinearGradient(P[0].x, P[0].y, P[n].x, P[n].y); gr.addColorStop(0, rgba(col, a * alpha)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fill();
    }
  });
}
/** draw time-offset copies of the character (afterimages / echoes). dir -1 = past, +1 = future. */
export function echoes(c: FxCtx, o: { n: number; step: number; dir: 1 | -1; tint: string; amt?: number; alpha: number; dx?: number; dy?: number; add?: boolean; scaleStep?: number }) {
  const g = c.g;
  for (let i = o.n; i >= 1; i--) {
    const cv = c.copy({ dt: o.dir * o.step * i, tint: o.tint, tintAmt: o.amt ?? 0.65, dx: (o.dx ?? 0) * i, dy: (o.dy ?? 0) * i, scale: 1 + (o.scaleStep ?? 0) * i });
    g.save(); g.globalAlpha = o.alpha * (1 - (i - 1) / o.n) * (1 - (i / (o.n + 1)) * 0.4); if (o.add) g.globalCompositeOperation = 'lighter';
    g.drawImage(cv, 0, 0); g.restore();
  }
}
export const vignette = (g: G, w: number, h: number, color: string, a: number) => {
  const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  gr.addColorStop(0, rgba(color, 0)); gr.addColorStop(1, rgba(color, a)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
};
export { mix, lighten };
