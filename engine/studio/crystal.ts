// Faceted mirror-crystal material: each convex solid is split into fan facets whose reflection tint changes with the
// camera yaw and time (so the surface "reflects" a procedural sky/horizon), plus bright edge glints.
import { P2, V, V3, add, cross, mul, norm, sub, mix3 } from './math3';
import { Mat, RC, Scene, SolidOpts, bounds, M, mix, polyPath, rgba, solid } from './paint';
import { hash, rng } from '../core/math';

export const MIRROR = M('#9fb0d8', { light: '#f4fbff', shadow: '#262a5c', outline: '#0b0f30', rim: '#7ff3ff' });
export function crystal(sc: Scene, rc: RC, pts: V3[], seed: number, o: SolidOpts & { mat?: Mat; sky?: string; ground?: string; glints?: number } = {}) {
  const m = o.mat ?? MIRROR;
  solid(sc, rc, pts, m, {
    sharp: true, lw: 1.3, ...o,
    after: (bb, hull) => {
      const g = rc.g, r = rng(seed * 7 + 3);
      const n = hull.length;
      g.save(); g.beginPath(); polyPath(g, hull); g.clip();
      const cx = bb.c.x + (r() - 0.5) * bb.r * 0.9, cy = bb.c.y + (r() - 0.5) * bb.r * 0.9;
      for (let i = 0; i < n; i++) {
        const h = hash(seed * 13 + i), sh = 0.5 + 0.5 * Math.sin(h * 6.283 + rc.view.yaw * 0.042 + rc.time * 0.5);
        g.fillStyle = rgba(mix(rc.c(m.shadow), rc.c(m.light), sh), 0.24 + 0.36 * sh);
        g.beginPath(); g.moveTo(hull[i].x, hull[i].y); g.lineTo(hull[(i + 1) % n].x, hull[(i + 1) % n].y); g.lineTo(cx, cy); g.closePath(); g.fill();
      }
      const gr = g.createLinearGradient(0, bb.c.y - bb.r * 1.3, 0, bb.c.y + bb.r * 1.3);
      gr.addColorStop(0, rgba(o.sky ?? '#e6f6ff', 0.42)); gr.addColorStop(0.5, rgba('#7e90d0', 0.06)); gr.addColorStop(0.56, rgba('#ffffff', 0.18)); gr.addColorStop(0.6, rgba(o.ground ?? '#2a1860', 0.32)); gr.addColorStop(1, rgba('#14104a', 0.5));
      g.fillStyle = gr; g.fillRect(bb.x0, bb.y0, bb.x1 - bb.x0, bb.y1 - bb.y0);
      g.strokeStyle = rgba('#ffffff', 0.55); g.lineWidth = Math.max(0.8, bb.r * 0.012); g.beginPath();
      for (let i = 0; i < n; i += 2) { g.moveTo(cx, cy); g.lineTo(hull[i].x, hull[i].y); }
      g.stroke();
      g.restore();
      const k = Math.floor((hash(seed) + rc.time * 0.35) * n) % n;
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,0.9)';
      for (let q = 0; q < (o.glints ?? 1); q++) { const p = hull[(k + q * 3) % n], s = Math.max(2, bb.r * 0.14); g.beginPath(); g.moveTo(p.x - s, p.y); g.lineTo(p.x, p.y - s * 0.18); g.lineTo(p.x + s, p.y); g.lineTo(p.x, p.y + s * 0.18); g.closePath(); g.moveTo(p.x, p.y - s); g.lineTo(p.x + s * 0.16, p.y); g.lineTo(p.x, p.y + s); g.lineTo(p.x - s * 0.16, p.y); g.closePath(); g.fill(); }
      g.restore();
      void M;
    },
  });
}
/** elongated crystal between two points with an irregular mid-section (seeded, so each limb has its own cut) */
export function shardBetween(a: V3, b: V3, w: number, seed: number, belly = 0.4): V3[] {
  const d = norm(sub(b, a));
  let u = cross(d, V(0, 0, 1)); if (Math.hypot(u.x, u.y, u.z) < 0.2) u = cross(d, V(0, 1, 0));
  u = norm(u); const v = norm(cross(d, u));
  const r = rng(seed), out: V3[] = [a, b];
  for (const t of [belly - 0.18, belly, 1 - belly + 0.1]) {
    const c = mix3(a, b, Math.max(0.05, Math.min(0.95, t)));
    for (let k = 0; k < 4; k++) { const an = (k / 4) * 6.283 + r() * 0.8, rr = w * (0.7 + r() * 0.6) * (t === belly ? 1 : 0.75); out.push(add(c, add(mul(u, Math.cos(an) * rr), mul(v, Math.sin(an) * rr)))); }
  }
  return out;
}
export { hash };
