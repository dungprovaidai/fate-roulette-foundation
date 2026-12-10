// Reusable water-manipulation VFX (streams, whirlpools, tidal barriers, splashes, shock rings, water spears).
// Pure functions of (ctx, frame-time, seed). Used by Poseidon and the Kraken and available to any future scene.
import React from 'react';
import { TAU, clamp, ease, hash } from '../../../core/math';
import { Ctx, Pt, f1, lgrad, rgrad, ribbon, smoothPath } from '../rig/paint';

export interface WaterPal { deep: string; mid: string; light: string; foam: string; glow: string }
export const WATER: WaterPal = { deep: '#0b3f66', mid: '#2796bd', light: '#8fe9f2', foam: '#f0fdff', glow: '#6ff3e6' };
export const DEEPWATER: WaterPal = { deep: '#071d3a', mid: '#1d5f8f', light: '#5fc6dc', foam: '#d8f6ff', glow: '#3de0d0' };
const rnd = (seed: number, i: number) => hash(seed * 131 + i * 977 + 13);

const offsetLine = (pts: Pt[], widths: number[], lateral: number): Pt[] =>
  pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: p.x - ((b.y - a.y) / l) * widths[i] * lateral, y: p.y + ((b.x - a.x) / l) * widths[i] * lateral };
  });
const line = (pts: Pt[]) => 'M' + pts.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' L');

export const Droplets: React.FC<{ c: Ctx; pts: Pt[]; t: number; seed: number; n?: number; spread?: number; pal?: WaterPal; alpha?: number }> = ({ pts, t, seed, n = 12, spread = 14, pal = WATER, alpha = 1 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const k = rnd(seed, i), j = Math.floor(k * (pts.length - 1));
      const ph = (t * 0.05 + rnd(seed, i + 40)) % 1;
      const p = pts[j];
      const ang = rnd(seed, i + 80) * TAU;
      const x = p.x + Math.cos(ang) * spread * ph * (0.4 + rnd(seed, i + 3)), y = p.y + Math.sin(ang) * spread * ph - 10 * ph + 18 * ph * ph;
      return <circle key={i} cx={f1(x)} cy={f1(y)} r={f1((1 + rnd(seed, i + 9) * 3) * (1 - ph * 0.6))} fill={i % 3 ? pal.light : pal.foam} opacity={(1 - ph) * 0.85 * alpha} />;
    })}
  </g>
);

export const WaterStream: React.FC<{ c: Ctx; pts: Pt[]; w0: number; w1: number; t: number; pal?: WaterPal; seed?: number; flow?: number; opacity?: number; drops?: number }> = ({ c, pts, w0, w1, t, pal = WATER, seed = 1, flow = 1, opacity = 1, drops = 10 }) => {
  const n = pts.length;
  const widths = pts.map((_, i) => (w0 + (w1 - w0) * (i / (n - 1))) * (0.8 + 0.2 * Math.sin(i * 1.7 - t * 0.3 * flow)));
  const d = ribbon(pts, widths);
  const [gd, gf] = lgrad(c, [[0, pal.light, 0.9], [0.45, pal.mid, 0.82], [1, pal.deep, 0.88]], pts[0], pts[n - 1]);
  return (
    <g opacity={opacity}>
      {gd}
      <path d={d} fill={gf} stroke={pal.deep} strokeWidth={2} strokeOpacity={0.6} />
      {[-0.55, 0, 0.55].map((lat, i) => (
        <path key={i} d={line(offsetLine(pts, widths, lat))} fill="none" stroke={i === 1 ? pal.foam : pal.light} strokeWidth={i === 1 ? 2.2 : 1.6} strokeOpacity={0.75} strokeLinecap="round" strokeDasharray={`${10 + i * 5} ${18 + i * 7}`} strokeDashoffset={-t * (5 + i * 2) * flow} />
      ))}
      <path d={line(offsetLine(pts, widths, 0.92))} fill="none" stroke={pal.foam} strokeWidth={2} strokeOpacity={0.55} strokeDasharray="3 9" strokeDashoffset={-t * 3 * flow} />
      <Droplets c={c} pts={pts} t={t} seed={seed} n={drops} spread={w0 * 1.4 + 10} pal={pal} alpha={opacity} />
    </g>
  );
};

/** Elliptical (perspective-flattened) whirlpool with spiral arms, dark eye, foam rim and flung spray. */
export const Whirlpool: React.FC<{ c: Ctx; cx: number; cy: number; rx: number; ry: number; t: number; arms?: number; pal?: WaterPal; growth?: number; seed?: number; half?: 'back' | 'front' | 'all' }> = ({ c, cx, cy, rx, ry, t, arms = 5, pal = DEEPWATER, growth = 1, seed = 3, half = 'all' }) => {
  const g = ease.outCubic(clamp(growth));
  const R = rx * g, aspect = ry / rx;
  const [d1, f1g] = rgrad(c, [[0, '#010a14', 0.95], [0.35, pal.deep, 0.9], [0.8, pal.mid, 0.55], [1, pal.light, 0.0]], { cx, cy, r: R });
  const armsEls = Array.from({ length: arms }, (_, k) => {
    const pts: Pt[] = [];
    for (let s = 0; s <= 1.0001; s += 1 / 26) {
      const ang = (k * TAU) / arms + s * 5.4 - t * 0.17;
      const r = R * Math.pow(s, 0.8) * 0.98 + 3;
      pts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r * aspect });
    }
    const ws = pts.map((_, i) => 2 + 9 * Math.sin((i / (pts.length - 1)) * Math.PI) * (0.4 + 0.6 * g));
    return (
      <g key={k}>
        <path d={ribbon(pts, ws)} fill={pal.mid} opacity={0.55} />
        <path d={line(pts)} fill="none" stroke={pal.foam} strokeWidth={2.2} strokeOpacity={0.8} strokeDasharray="14 12" strokeDashoffset={-t * 1.6} strokeLinecap="round" />
      </g>
    );
  });
  const rim = [1, 0.8, 0.6].map((s, i) => <ellipse key={i} cx={cx} cy={cy} rx={R * s} ry={R * s * aspect} fill="none" stroke={pal.foam} strokeWidth={2.5 - i * 0.6} strokeOpacity={0.55 - i * 0.12} strokeDasharray={`${18 + i * 6} ${10 + i * 4}`} strokeDashoffset={t * (2 + i)} />);
  const spray = Array.from({ length: 16 }, (_, i) => {
    const ph = (t * 0.03 + rnd(seed, i)) % 1, ang = rnd(seed, i + 30) * TAU + t * 0.06;
    const r = R * (0.75 + 0.35 * rnd(seed, i + 2));
    return <circle key={i} cx={f1(cx + Math.cos(ang) * r)} cy={f1(cy + Math.sin(ang) * r * aspect - ph * R * 0.5)} r={f1(2 + rnd(seed, i + 8) * 4 * (1 - ph))} fill={pal.foam} opacity={(1 - ph) * 0.8 * g} />;
  });
  const clipId = c.id();
  const clip = half === 'all' ? null : <clipPath id={clipId}><rect x={cx - R * 1.6} y={half === 'back' ? cy - R * 3 : cy} width={R * 3.2} height={R * 3} /></clipPath>;
  return (
    <g clipPath={clip ? `url(#${clipId})` : undefined}>
      {clip}{d1}
      <ellipse cx={cx} cy={cy} rx={R} ry={R * aspect} fill={f1g} />
      {armsEls}{rim}{spray}
    </g>
  );
};

/** A rising curved sheet of water with a curling, foam-scalloped crest (tidal barrier / wave wall). */
export const TidalBarrier: React.FC<{ c: Ctx; x: number; y: number; w: number; h: number; t: number; rise: number; dir?: 1 | -1; pal?: WaterPal; seed?: number }> = ({ c, x, y, w, h, t, rise, dir = 1, pal = WATER, seed = 5 }) => {
  const r = ease.outBack(clamp(rise)), H = h * r, W = w;
  const top: Pt[] = [], base: Pt[] = [];
  for (let i = 0; i <= 14; i++) {
    const s = i / 14;
    const arch = Math.sin(s * Math.PI);
    top.push({ x: x + dir * (s - 0.5) * W + dir * Math.pow(s, 3) * W * 0.18, y: y - H * (0.35 + 0.65 * Math.pow(arch, 0.65)) + Math.sin(t * 0.22 + s * 9) * 3 });
    base.push({ x: x + dir * (s - 0.5) * W, y: y + 6 * Math.sin(s * 3 + t * 0.2) });
  }
  const d = smoothPath([...top, ...base.reverse()], true);
  const [gd, gf] = lgrad(c, [[0, pal.foam, 0.85], [0.18, pal.light, 0.75], [0.6, pal.mid, 0.62], [1, pal.deep, 0.72]], { x, y: y - H }, { x, y });
  const clipId = c.id();
  const foam = top.map((p, i) => (
    <circle key={i} cx={f1(p.x)} cy={f1(p.y + 2 + 3 * Math.sin(i * 2.1 + t * 0.4))} r={f1(5 + 5 * hash(i + seed * 17) + 2 * Math.sin(t * 0.3 + i))} fill={pal.foam} opacity={0.95} />
  ));
  return (
    <g>
      {gd}
      <clipPath id={clipId}><path d={d} /></clipPath>
      <path d={d} fill={gf} stroke={pal.light} strokeWidth={2.5} strokeOpacity={0.7} />
      <g clipPath={`url(#${clipId})`}>
        {Array.from({ length: 9 }, (_, i) => {
          const s = (i + 0.5) / 9;
          const bx = x + dir * (s - 0.5) * W;
          const pts: Pt[] = Array.from({ length: 8 }, (_, j) => ({ x: bx + Math.sin(j * 0.9 + i * 2 + t * 0.12) * 7 * dir, y: y - (H * j) / 7 }));
          return <path key={i} d={line(pts)} fill="none" stroke={i % 2 ? pal.foam : pal.light} strokeWidth={2} strokeOpacity={0.5} strokeDasharray="18 22" strokeDashoffset={t * (3 + (i % 3))} />;
        })}
        {Array.from({ length: 14 }, (_, i) => {
          const ph = (t * 0.016 * (0.6 + rnd(seed, i)) + rnd(seed, i + 20)) % 1;
          return <circle key={i} cx={f1(x + dir * (rnd(seed, i + 50) - 0.5) * W * 0.9)} cy={f1(y - ph * H * 0.95)} r={f1(2 + rnd(seed, i + 7) * 5)} fill="none" stroke={pal.foam} strokeWidth={1.6} opacity={0.6} />;
        })}
      </g>
      {foam}
    </g>
  );
};

export const Splash: React.FC<{ c: Ctx; x: number; y: number; t: number; power?: number; seed?: number; n?: number; pal?: WaterPal; dir?: number }> = ({ x, y, t, power = 1, seed = 9, n = 26, pal = WATER, dir = 0 }) => {
  if (t < 0) return null;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + (rnd(seed, i) - 0.5) * 2.4 + dir * 0.6;
        const sp = (4 + rnd(seed, i + 30) * 9) * power;
        const px = x + Math.cos(a) * sp * t * 0.7, py = y + Math.sin(a) * sp * t * 0.7 + 0.13 * t * t * 0.5 * power;
        const life = clamp(1 - t / (34 + rnd(seed, i + 6) * 20));
        if (life <= 0) return null;
        return <ellipse key={i} cx={f1(px)} cy={f1(py)} rx={f1((2 + rnd(seed, i + 4) * 4) * life * power)} ry={f1((2.6 + rnd(seed, i + 4) * 5) * life * power)} fill={i % 3 ? pal.light : pal.foam} opacity={life * 0.9} />;
      })}
      <ellipse cx={x} cy={y} rx={(t * 5 + 6) * power} ry={(t * 1.4 + 2) * power} fill="none" stroke={pal.foam} strokeWidth={3} opacity={clamp(1 - t / 24) * 0.8} />
    </g>
  );
};

export const ShockRing: React.FC<{ x: number; y: number; t: number; r: number; flat?: number; color?: string; w?: number; life?: number }> = ({ x, y, t, r, flat = 0.3, color = '#dffcff', w = 5, life = 20 }) => {
  const k = clamp(t / life);
  if (t < 0 || k >= 1) return null;
  const e = ease.outCubic(k);
  return <ellipse cx={x} cy={y} rx={r * e} ry={r * e * flat} fill="none" stroke={color} strokeWidth={w * (1 - k)} opacity={(1 - k) * 0.9} />;
};

/** Spiralling lance of water: braided core, helical rings, flaring tip and wake. progress 0..1 travels from->to. */
export const WaterSpear: React.FC<{ c: Ctx; from: Pt; to: Pt; progress: number; t: number; width?: number; pal?: WaterPal; seed?: number; tail?: number }> = ({ c, from, to, progress, t, width = 22, pal = WATER, seed = 4, tail = 0.55 }) => {
  const p = ease.outQuart(clamp(progress));
  const hx = from.x + (to.x - from.x) * p, hy = from.y + (to.y - from.y) * p;
  const tx0 = from.x + (to.x - from.x) * Math.max(0, p - tail), ty0 = from.y + (to.y - from.y) * Math.max(0, p - tail);
  const ang = Math.atan2(to.y - from.y, to.x - from.x), nx = -Math.sin(ang), ny = Math.cos(ang);
  const pts: Pt[] = Array.from({ length: 14 }, (_, i) => { const s = i / 13; return { x: tx0 + (hx - tx0) * s, y: ty0 + (hy - ty0) * s }; });
  const rings = Array.from({ length: 7 }, (_, i) => {
    const s = (((i / 7 + t * 0.03) % 1) * 0.9 + 0.08);
    const px = tx0 + (hx - tx0) * s, py = ty0 + (hy - ty0) * s, rr = width * 0.95 * Math.sin(s * 2.4 + 0.2);
    return <ellipse key={i} cx={f1(px)} cy={f1(py)} rx={f1(rr * 0.28)} ry={f1(rr)} transform={`rotate(${f1((ang * 180) / Math.PI)} ${f1(px)} ${f1(py)})`} fill="none" stroke={i % 2 ? pal.foam : pal.light} strokeWidth={2.4} opacity={0.8} />;
  });
  const flare = Array.from({ length: 9 }, (_, i) => {
    const a = ang + (rnd(seed, i) - 0.5) * 1.5, l = (24 + rnd(seed, i + 9) * 50) * Math.min(1, p * 2);
    return <path key={i} d={`M${f1(hx)},${f1(hy)} L${f1(hx + Math.cos(a) * l + nx * (rnd(seed, i + 2) - 0.5) * 20)},${f1(hy + Math.sin(a) * l + ny * (rnd(seed, i + 2) - 0.5) * 20)}`} stroke={pal.foam} strokeWidth={2.4} strokeLinecap="round" opacity={0.75} />;
  });
  const [g, gf] = rgrad(c, [[0, '#ffffff', 0.95], [0.4, pal.glow, 0.5], [1, pal.glow, 0]], { cx: hx, cy: hy, r: width * 1.8 });
  return (
    <g>
      <WaterStream c={c} pts={pts} w0={width * 0.15} w1={width * 0.95} t={t} pal={pal} seed={seed} flow={2.4} drops={14} />
      {rings}{flare}{g}
      <circle cx={hx} cy={hy} r={width * 1.8} fill={gf} />
    </g>
  );
};
