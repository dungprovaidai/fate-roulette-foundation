// Ink clouds, shadow tendrils and wisps. Deterministic blob-fields with soft-looking layered edges.
import React from 'react';
import { TAU, clamp, ease, hash, noise1 } from '../../../core/math';
import { Ctx, Pt, f1, ribbon, rgrad, smoothPath } from '../rig/paint';

const rnd = (seed: number, i: number) => hash(seed * 211 + i * 613 + 5);

const blobPath = (cx: number, cy: number, r: number, seed: number, wob = 0.28, n = 9, ph = 0) => {
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const rr = r * (1 + wob * noise1(i * 1.3 + seed * 7 + ph, seed));
    pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr * 0.9 });
  }
  return smoothPath(pts, true);
};

/** Billowing ink / smoke cloud expanding from (x,y). t = frames since release. */
export const InkCloud: React.FC<{ c: Ctx; x: number; y: number; t: number; r: number; seed?: number; color?: string; edge?: string; n?: number; opacity?: number; life?: number; rise?: number }> = ({ c, x, y, t, r, seed = 2, color = '#120a22', edge = '#3b2a63', n = 20, opacity = 1, life = 130, rise = 0.35 }) => {
  if (t < 0) return null;
  const grow = ease.outCubic(clamp(t / 26));
  const fade = clamp(1 - Math.max(0, t - life * 0.55) / (life * 0.45));
  if (fade <= 0) return null;
  const [gd, gf] = rgrad(c, [[0, edge, 0.0], [0.75, edge, 0.0], [1, edge, 0.55]], { cx: 0, cy: 0, r: 1 });
  void gd; void gf;
  const blobs = Array.from({ length: n }, (_, i) => {
    const a = rnd(seed, i) * TAU, d = Math.sqrt(rnd(seed, i + 40)) * r * grow;
    const bx = x + Math.cos(a) * d * 1.15 + noise1(t * 0.02 + i, seed) * 14;
    const by = y + Math.sin(a) * d * 0.8 - t * rise * (0.3 + rnd(seed, i + 7)) * 0.5;
    const br = r * (0.2 + rnd(seed, i + 90) * 0.32) * (0.4 + 0.6 * grow);
    return { bx, by, br, i };
  });
  return (
    <g opacity={fade * opacity}>
      {blobs.map(({ bx, by, br, i }) => <path key={`e${i}`} d={blobPath(bx, by, br * 1.12, seed + i, 0.34, 9, t * 0.015)} fill={edge} opacity={0.5} />)}
      {blobs.map(({ bx, by, br, i }) => <path key={`b${i}`} d={blobPath(bx - 2, by - 2, br, seed + i, 0.3, 9, t * 0.015)} fill={color} opacity={0.93} />)}
      {blobs.filter((_, i) => i % 3 === 0).map(({ bx, by, br, i }) => <path key={`h${i}`} d={blobPath(bx - br * 0.25, by - br * 0.3, br * 0.45, seed + i + 3, 0.3)} fill={edge} opacity={0.22} />)}
    </g>
  );
};

/** A wavering, tapering tendril of living shadow with a clawed tip. */
export const ShadowTendril: React.FC<{ from: Pt; to: Pt; t: number; w?: number; seed?: number; color?: string; edge?: string; claw?: boolean; sway?: number }> = ({ from, to, t, w = 10, seed = 1, color = '#0a0612', edge = '#5a3f93', claw = true, sway = 1 }) => {
  const n = 14;
  const dx = to.x - from.x, dy = to.y - from.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const pts: Pt[] = Array.from({ length: n }, (_, i) => {
    const s = i / (n - 1);
    const off = Math.sin(s * 6 - t * 0.22 + seed * 2) * L * 0.07 * Math.sin(s * Math.PI) * sway + noise1(t * 0.05 + s * 3, seed) * L * 0.025;
    return { x: from.x + dx * s + nx * off, y: from.y + dy * s + ny * off };
  });
  const ws = pts.map((_, i) => w * (1 - (i / (n - 1)) * 0.92) + 0.6);
  const tip = pts[n - 1], pr = pts[n - 3];
  const ang = Math.atan2(tip.y - pr.y, tip.x - pr.x);
  return (
    <g>
      <path d={ribbon(pts, ws.map((v) => v + 2.4), { tip: true })} fill={edge} opacity={0.65} />
      <path d={ribbon(pts, ws, { tip: true })} fill={color} />
      {claw && [-0.55, -0.18, 0.18, 0.55].map((o, i) => (
        <path key={i} d={`M${f1(tip.x)},${f1(tip.y)} q${f1(Math.cos(ang + o) * 9)},${f1(Math.sin(ang + o) * 9)} ${f1(Math.cos(ang + o * 1.6) * 20)},${f1(Math.sin(ang + o * 1.6) * 20)}`} fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
      ))}
    </g>
  );
};

export const ShadowWisps: React.FC<{ x: number; y: number; t: number; w: number; h: number; seed?: number; n?: number; color?: string; alpha?: number }> = ({ x, y, t, w, h, seed = 3, n = 14, color = '#150d26', alpha = 0.8 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const ph = (t * 0.018 * (0.6 + rnd(seed, i)) + rnd(seed, i + 20)) % 1;
      const bx = x + (rnd(seed, i + 3) - 0.5) * w + noise1(t * 0.03 + i, seed) * 16;
      const by = y - ph * h;
      const l = 24 + rnd(seed, i + 9) * 50;
      const pts: Pt[] = Array.from({ length: 6 }, (_, j) => ({ x: bx + Math.sin(j * 0.8 + t * 0.1 + i) * 9, y: by - (j * l) / 5 }));
      return <path key={i} d={ribbon(pts, [5, 4.6, 4, 3, 1.8, 0.4].map((v) => v * (1 - ph * 0.5)))} fill={color} opacity={(1 - ph) * alpha} />;
    })}
  </g>
);
