// Reusable REFLECTION module: mirrored clones, reflective panes, mirror cages and shard fragmentation of a rendered character.
import { G, glow, mix, rgba, lighten } from './paint';
import { P2, V, V3, proj, View } from './math3';
import { rng, hash } from '../core/math';
import { additive, sstep } from './fxlib';
import type { FxCtx } from './character';

/** reflective sheen painted onto a rendered canvas (source-atop keeps it inside the silhouette) */
export function sheen(cv: any, p: number, tint: string, amt = 0.35, seed = 1) {
  const g = cv.getContext('2d') as G;
  g.save(); g.globalCompositeOperation = 'source-atop';
  const w = cv.width, h = cv.height;
  const gr = g.createLinearGradient(0, 0, w, h);
  const o = (((p * 1.6) % 1) + 1) % 1;
  gr.addColorStop(0, rgba(tint, amt)); gr.addColorStop(Math.max(0, o - 0.08), rgba(tint, amt * 0.5)); gr.addColorStop(o, rgba('#ffffff', amt * 1.6)); gr.addColorStop(Math.min(1, o + 0.05), rgba(tint, amt * 0.4)); gr.addColorStop(1, rgba(tint, amt));
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(seed);
  g.strokeStyle = rgba('#ffffff', 0.35); g.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x - h * 0.4, h); g.stroke(); }
  g.restore();
  return cv;
}
/** mirrored clone about the vertical axis x = axisX; `dt` shifts the animation so reflections lag/lead the original */
export function mirrorClone(c: FxCtx, axisX: number, o: { dt?: number; dx?: number; alpha?: number; tint?: string; amt?: number; clip?: string; yaw?: number; scale?: number }) {
  const cv = sheen(c.copy({ dt: o.dt ?? 0, tint: o.tint ?? '#9fe9ff', tintAmt: o.amt ?? 0.4, clip: o.clip, yaw: o.yaw, scale: o.scale }), c.p * 2 + (o.dx ?? 0) * 0.01, '#bfeaff', 0.3, 3);
  const g = c.g;
  g.save(); g.globalAlpha = o.alpha ?? 0.8; g.translate(axisX * 2 + (o.dx ?? 0), 0); g.scale(-1, 1); g.drawImage(cv, 0, 0); g.restore();
}
/** a single polished glass pane (quad) with moving reflection streaks, bevel and glints */
export function pane(g: G, q: P2[], t: number, seed: number, tint: string, alpha = 1, o: { cracks?: boolean; bright?: number } = {}) {
  const cx = (q[0].x + q[2].x) / 2, cy = (q[0].y + q[2].y) / 2;
  const w = Math.hypot(q[1].x - q[0].x, q[1].y - q[0].y), h = Math.hypot(q[3].x - q[0].x, q[3].y - q[0].y);
  g.save();
  g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath();
  const gr = g.createLinearGradient(q[0].x, q[0].y, q[2].x, q[2].y);
  const o2 = ((((t * 0.35 + hash(seed)) % 1) + 1) % 1);
  gr.addColorStop(0, rgba(mix(tint, '#10203a', 0.5), 0.5 * alpha)); gr.addColorStop(Math.max(0, o2 - 0.12), rgba(tint, 0.2 * alpha)); gr.addColorStop(o2, rgba('#ffffff', (o.bright ?? 0.7) * alpha)); gr.addColorStop(Math.min(1, o2 + 0.1), rgba(tint, 0.25 * alpha)); gr.addColorStop(1, rgba(mix(tint, '#050a18', 0.6), 0.55 * alpha));
  g.fillStyle = gr; g.fill(); g.clip();
  const r = rng(seed * 13 + 1);
  additive(g, () => {
    for (let i = 0; i < 4; i++) { const x = r(), wd = 0.02 + r() * 0.05; g.fillStyle = rgba('#ffffff', 0.12 * alpha); g.beginPath(); g.moveTo(cx - w / 2 + w * (x - wd) , cy - h / 2); g.lineTo(cx - w / 2 + w * (x + wd), cy - h / 2); g.lineTo(cx - w / 2 + w * (x + wd) - h * 0.35, cy + h / 2); g.lineTo(cx - w / 2 + w * (x - wd) - h * 0.35, cy + h / 2); g.fill(); }
  });
  if (o.cracks) { g.strokeStyle = rgba('#ffffff', 0.5 * alpha); g.lineWidth = 1; const ox = cx + (r() - 0.5) * w * 0.4, oy = cy + (r() - 0.5) * h * 0.4; for (let i = 0; i < 5; i++) { const a = r() * 6.28; let x = ox, y = oy; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += Math.cos(a + (r() - 0.5)) * w * 0.14; y += Math.sin(a + (r() - 0.5)) * h * 0.14; g.lineTo(x, y); } g.stroke(); } }
  g.restore();
  g.save(); g.strokeStyle = rgba(lighten(tint, 0.7), 0.9 * alpha); g.lineWidth = 2; g.lineJoin = 'miter'; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.stroke(); g.restore();
  additive(g, () => glow(g, q[0].x, q[0].y, 8, '#ffffff', 0.5 * alpha));
}
/** hexagonal mirror prison around ground point `at` (character space px offset from the ground anchor); panes fly in, lock, and shimmer. */
export function mirrorCage(c: FxCtx, at: V3, radius: number, height: number, sides: number, p: number, t: number, tint = '#9fe9ff') {
  const g = c.g, v: View = c.view;
  const lock = sstep(0.12, 0.55, p), out = 1 - sstep(0.86, 1, p);
  if (lock <= 0 || out <= 0) return;
  type Q = { q: P2[]; d: number; i: number };
  const panes: Q[] = [];
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2 + 0.2, a1 = ((i + 1) / sides) * Math.PI * 2 + 0.2;
    const stag = sstep(i * 0.06, i * 0.06 + 0.4, lock);
    const rr = radius * (1 + (1 - stag) * 1.4), hh = height * (0.3 + 0.7 * stag);
    const P = (a: number, y: number): V3 => V(at.x + Math.cos(a) * rr, at.y + y, at.z + Math.sin(a) * rr);
    const pts = [P(a0, 0), P(a1, 0), P(a1, hh), P(a0, hh)].map((q) => proj(q, v));
    const mid = proj(P((a0 + a1) / 2, hh / 2), v);
    panes.push({ q: pts, d: mid.d, i });
  }
  panes.sort((a, b) => a.d - b.d);
  const base = proj(at, v);
  // floor sigil
  g.save(); g.globalAlpha = out; additive(g, () => { g.strokeStyle = rgba(tint, 0.7 * lock); g.lineWidth = 2; g.beginPath(); g.ellipse(base.x, base.y, radius * v.s, radius * v.s * 0.18, 0, 0, Math.PI * 2); g.stroke(); });
  for (const s of panes) { g.globalAlpha = out * (s.d < 0 ? 0.55 : 0.8); pane(g, s.q, t, s.i + 1, tint, 1, { cracks: s.i % 2 === 0 }); }
  g.restore();
}
/** shatter a rendered canvas into glassy triangular shards. p: 0 whole -> 1 fully burst; burst/rejoin handled by caller via `amount`. */
export function fragment(g: G, cv: any, box: { x: number; y: number; w: number; h: number }, amount: number, seed: number, o: { cols?: number; rows?: number; spin?: number; edge?: string; gravity?: number; tint?: string; tintAmt?: number } = {}) {
  const cols = o.cols ?? 7, rows = o.rows ?? 11;
  const r = rng(seed);
  const pts: P2[][] = [];
  for (let j = 0; j <= rows; j++) { const row: P2[] = []; for (let i = 0; i <= cols; i++) { const jx = i === 0 || i === cols ? 0 : (r() - 0.5) * 0.7, jy = j === 0 || j === rows ? 0 : (r() - 0.5) * 0.7; row.push({ x: box.x + ((i + jx) / cols) * box.w, y: box.y + ((j + jy) / rows) * box.h }); } pts.push(row); }
  const cx = box.x + box.w / 2, cy = box.y + box.h * 0.5;
  const tris: P2[][] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i];
    if ((i + j) % 2) tris.push([a, b, d], [b, c, d]); else tris.push([a, b, c], [a, c, d]);
  }
  tris.forEach((t, k) => {
    const mx = (t[0].x + t[1].x + t[2].x) / 3, my = (t[0].y + t[1].y + t[2].y) / 3;
    const dx = mx - cx, dy = my - cy, dl = Math.hypot(dx, dy) || 1;
    const rr = hash(seed * 31 + k), r2 = hash(seed * 17 + k * 3);
    const mag = amount * (60 + rr * 160), lift = amount * (r2 - 0.4) * 90;
    const ox = (dx / dl) * mag + (rr - 0.5) * amount * 50, oy = (dy / dl) * mag * 0.6 + lift + (o.gravity ?? 0) * amount * amount * 40 * rr;
    const rot = (r2 - 0.5) * (o.spin ?? 1.6) * amount;
    g.save(); g.translate(mx + ox, my + oy); g.rotate(rot); g.translate(-mx, -my);
    g.beginPath(); g.moveTo(t[0].x, t[0].y); g.lineTo(t[1].x, t[1].y); g.lineTo(t[2].x, t[2].y); g.closePath(); g.clip();
    g.drawImage(cv, 0, 0);
    if (o.tint) { g.fillStyle = rgba(o.tint, (o.tintAmt ?? 0.25) * (0.4 + rr * 0.6)); g.fill(); }
    g.restore();
    if (amount > 0.01) { g.save(); g.translate(mx + ox, my + oy); g.rotate(rot); g.translate(-mx, -my); g.strokeStyle = rgba(o.edge ?? '#d8f6ff', Math.min(0.9, 0.25 + amount)); g.lineWidth = 1.2; g.beginPath(); g.moveTo(t[0].x, t[0].y); g.lineTo(t[1].x, t[1].y); g.lineTo(t[2].x, t[2].y); g.closePath(); g.stroke(); g.restore(); }
  });
}
