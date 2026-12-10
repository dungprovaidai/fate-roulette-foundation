// Reusable deterministic VFX primitives (SVG). All inputs are explicit; randomness is hash-seeded.
import React from 'react';
import { TAU, clamp, hash, lerp } from './math';

export const rnd = (seed: number, i: number, k = 0) => hash(seed * 91.7 + i * 13.13 + k * 7.77);
export const f2 = (n: number) => (Math.round(n * 100) / 100).toString();
export const env = (u: number, a: number, b: number, c: number, d: number) => // trapezoid: rises a->b, holds, falls c->d
  clamp((u - a) / Math.max(1e-6, b - a)) * (1 - clamp((u - c) / Math.max(1e-6, d - c)));

/** ground-plane or screen ellipse ring */
export const Ring: React.FC<{ cx: number; cy: number; r: number; sq?: number; stroke: string; w?: number; op?: number; dash?: string; fill?: string }> = ({ cx, cy, r, sq = 1, stroke, w = 2, op = 1, dash, fill }) => (
  <ellipse cx={f2(cx)} cy={f2(cy)} rx={f2(r)} ry={f2(r * sq)} fill={fill ?? 'none'} stroke={stroke} strokeWidth={w} opacity={op} strokeDasharray={dash} />
);
/** radial soft glow (needs unique id) */
export const Glow: React.FC<{ id: string; cx: number; cy: number; r: number; color: string; op?: number; sq?: number }> = ({ id, cx, cy, r, color, op = 1, sq = 1 }) => (
  <g opacity={op}>
    <defs><radialGradient id={id}><stop offset="0" stopColor={color} stopOpacity={0.9} /><stop offset="0.45" stopColor={color} stopOpacity={0.35} /><stop offset="1" stopColor={color} stopOpacity={0} /></radialGradient></defs>
    <ellipse cx={f2(cx)} cy={f2(cy)} rx={f2(r)} ry={f2(r * sq)} fill={`url(#${id})`} />
  </g>
);
/** n deterministic particles; fn gets (i, r1, r2, r3) */
export const particles = (n: number, seed: number, fn: (i: number, a: number, b: number, c: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => <g key={i}>{fn(i, rnd(seed, i, 1), rnd(seed, i, 2), rnd(seed, i, 3))}</g>);
/** jagged glass shard polygon */
export const shardD = (cx: number, cy: number, s: number, rot: number, seed: number) => {
  const pts: string[] = [];
  const n = 3 + Math.floor(rnd(seed, 1) * 2);
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU + rnd(seed, i, 5) * 0.6;
    const r = s * (0.45 + rnd(seed, i, 9) * 0.8);
    pts.push(`${f2(cx + Math.cos(a) * r * (i === 0 ? 1.7 : 1))},${f2(cy + Math.sin(a) * r * (i === 0 ? 1.7 : 1))}`);
  }
  return 'M' + pts.join('L') + 'Z';
};
/** pseudo-calligraphic talisman glyph (original, non-linguistic ritual marks) as a path in a [-1,1] box */
export const glyphD = (seed: number, s: number) => {
  let d = '';
  const strokes = 4 + Math.floor(rnd(seed, 0) * 4);
  for (let i = 0; i < strokes; i++) {
    const x0 = (rnd(seed, i, 1) * 2 - 1) * s * 0.7, y0 = ((i + 0.5) / strokes * 2 - 1) * s * 0.9;
    const x1 = x0 + (rnd(seed, i, 2) * 2 - 0.6) * s * 0.9, y1 = y0 + (rnd(seed, i, 3) * 2 - 1) * s * 0.18;
    const cx = (x0 + x1) / 2 + (rnd(seed, i, 4) - 0.5) * s * 0.7, cy = (y0 + y1) / 2 + (rnd(seed, i, 5) - 0.5) * s * 0.5;
    d += `M${f2(x0)},${f2(y0)}Q${f2(cx)},${f2(cy)} ${f2(x1)},${f2(y1)}`;
    if (rnd(seed, i, 6) > 0.5) d += `M${f2(cx)},${f2(cy - s * 0.12)}l${f2((rnd(seed, i, 7) - 0.5) * s * 0.5)},${f2(s * 0.3)}`;
  }
  return d;
};
/** sine wave polyline */
export const waveD = (x0: number, x1: number, y: number, amp: number, freq: number, ph: number, n = 40) => {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n);
    d += `${i ? 'L' : 'M'}${f2(x)},${f2(y + Math.sin(x * freq + ph) * amp)}`;
  }
  return d;
};
export const poly = (pts: [number, number][]) => 'M' + pts.map((p) => `${f2(p[0])},${f2(p[1])}`).join('L') + 'Z';
