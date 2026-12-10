// Magical VFX library: lightning, rune circles, shockwaves, impacts, energy orbs, weapon trails.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { DEG, TAU, Vec, clamp, ease, hash, rng, v, polar } from '../core/math';
import { W, H } from '../theme';

/** Procedural rune: a stave with branches. Returns an SVG path in a [-s,s] box. */
export function runePath(seed: number, s = 10): string {
  const r = rng(seed * 7919 + 13);
  let d = `M0,${-s} L0,${s}`;
  const n = 2 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const y = -s + r() * s * 1.5;
    const side = r() < 0.5 ? -1 : 1;
    const len = s * (0.5 + r() * 0.6);
    const dy = (r() < 0.5 ? -1 : 1) * s * (0.3 + r() * 0.6);
    d += ` M0,${y.toFixed(1)} L${(side * len).toFixed(1)},${(y + dy).toFixed(1)}`;
    if (r() < 0.25) d += ` L${(side * len * 0.2).toFixed(1)},${(y + dy * 1.7).toFixed(1)}`;
  }
  return d;
}

export function boltPoints(seed: number, a: Vec, b: Vec, depth = 6, jitter = 0.22): Vec[] {
  const r = rng(seed);
  let pts: Vec[] = [a, b];
  let amp = Math.hypot(b.x - a.x, b.y - a.y) * jitter;
  for (let d = 0; d < depth; d++) {
    const next: Vec[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i];
      const q = pts[i + 1];
      const mx = (p.x + q.x) / 2;
      const my = (p.y + q.y) / 2;
      const nx = -(q.y - p.y);
      const ny = q.x - p.x;
      const l = Math.hypot(nx, ny) || 1;
      const o = (r() - 0.5) * amp;
      next.push(p, { x: mx + (nx / l) * o, y: my + (ny / l) * o });
    }
    next.push(pts[pts.length - 1]);
    pts = next;
    amp *= 0.55;
  }
  return pts;
}
const toD = (pts: Vec[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

export const Lightning: React.FC<{
  at: number; dur?: number; from: Vec; to: Vec; color?: string; seed?: number; width?: number; branches?: number; flash?: number;
}> = ({ at, dur = 12, from, to, color = '150,210,255', seed = 1, width = 1, branches = 5, flash = 0.35 }) => {
  const frame = useCurrentFrame();
  const d = frame - at;
  if (d < 0 || d > dur) return null;
  const k = Math.floor(d / 2);
  const flick = d % 5 === 4 ? 0.35 : 1;
  const fade = Math.pow(1 - d / dur, 0.8) * flick;
  const main = boltPoints(seed * 100 + k, from, to, 7, 0.2);
  const br = Array.from({ length: branches }, (_, i) => {
    const r = hash(seed * 17 + i);
    const base = main[Math.floor((0.2 + r * 0.6) * main.length)];
    const ang = Math.atan2(to.y - from.y, to.x - from.x) + (hash(seed + i * 3) - 0.5) * 2.2;
    const len = 150 + hash(seed * 5 + i) * 300;
    return boltPoints(seed * 31 + i + k, base, { x: base.x + Math.cos(ang) * len, y: base.y + Math.sin(ang) * len }, 5, 0.3);
  });
  const all = [main, ...br];
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: `rgba(${color},${flash * fade})`, mixBlendMode: 'screen' }} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
        {all.map((p, i) => {
          const w = i === 0 ? width : width * 0.5;
          return (
            <g key={i} fill="none" strokeLinejoin="round" strokeLinecap="round" opacity={fade}>
              <path d={toD(p)} stroke={`rgba(${color},0.18)`} strokeWidth={36 * w} />
              <path d={toD(p)} stroke={`rgba(${color},0.45)`} strokeWidth={14 * w} />
              <path d={toD(p)} stroke="#fff" strokeWidth={4.5 * w} />
            </g>
          );
        })}
      </svg>
    </>
  );
};

/** Layered rune circle. `tilt` flattens it onto a ground plane (e.g. 0.3). progress draws it on. */
export const RuneCircle: React.FC<{
  cx: number; cy: number; r: number; color?: string; accent?: string; progress?: number; tilt?: number; spin?: number; seed?: number; glow?: number; runes?: number;
}> = ({ cx, cy, r, color = '255,214,120', accent = '255,255,255', progress = 1, tilt = 1, spin = 0, seed = 1, glow = 1, runes = 28 }) => {
  const frame = useCurrentFrame();
  const rot = spin * frame;
  const p = clamp(progress);
  const ring = (rad: number, w: number, o = 1, dash?: string) => (
    <g fill="none">
      <circle r={rad} stroke={`rgba(${color},${0.22 * glow * o})`} strokeWidth={w * 5} pathLength={1} strokeDasharray={dash ?? `${p} 1`} />
      <circle r={rad} stroke={`rgba(${color},${o})`} strokeWidth={w} pathLength={1} strokeDasharray={dash ?? `${p} 1`} />
    </g>
  );
  const star: Vec[] = Array.from({ length: 5 }, (_, i) => polar(-90 + i * 144, r * 0.62));
  const starD = star.map((s, i) => `${i ? 'L' : 'M'}${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(' ') + 'Z';
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      <g transform={`translate(${cx} ${cy}) scale(1 ${tilt})`} opacity={clamp(p * 3)}>
        <circle r={r * 1.05} fill={`rgba(${color},${0.06 * glow})`} />
        {ring(r, 3)}
        {ring(r * 0.86, 2, 0.8)}
        {ring(r * 0.66, 2, 0.7, '0.012 0.008')}
        <g transform={`rotate(${rot})`}>
          {Array.from({ length: runes }, (_, i) => {
            const a = (i / runes) * 360;
            const t = clamp(p * 1.3 - i / runes * 0.3);
            return (
              <g key={i} transform={`rotate(${a}) translate(0 ${-r * 0.93})`} opacity={t}>
                <path d={runePath(seed * 50 + i, r * 0.045)} stroke={`rgba(${color},1)`} strokeWidth={2.4} fill="none" strokeLinecap="round" />
              </g>
            );
          })}
        </g>
        <g transform={`rotate(${-rot * 0.6})`}>
          <path d={starD} stroke={`rgba(${accent},${0.85 * p})`} strokeWidth={2.2} fill="none" pathLength={1} strokeDasharray={`${p} 1`} />
          <path d={starD} stroke={`rgba(${color},${0.3 * p})`} strokeWidth={9} fill="none" />
          {Array.from({ length: 8 }, (_, i) => (
            <circle key={i} cx={polar(i * 45, r * 0.76).x} cy={polar(i * 45, r * 0.76).y} r={r * 0.018} fill={`rgba(${accent},${p})`} />
          ))}
        </g>
        {Array.from({ length: 72 }, (_, i) => {
          const a = polar(i * 5, r);
          const b = polar(i * 5, r * (i % 6 === 0 ? 0.94 : 0.97));
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={`rgba(${color},${0.6 * p})`} strokeWidth={1.5} />;
        })}
      </g>
    </svg>
  );
};

export const Shockwave: React.FC<{ at: number; x: number; y: number; maxR?: number; dur?: number; color?: string; tilt?: number; rings?: number }> = ({
  at, x, y, maxR = 600, dur = 26, color = '255,255,255', tilt = 1, rings = 2,
}) => {
  const frame = useCurrentFrame();
  const d = frame - at;
  if (d < 0 || d > dur) return null;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      {Array.from({ length: rings }, (_, i) => {
        const t = clamp((d - i * 3) / dur);
        const e = ease.outCubic(t);
        return (
          <ellipse key={i} cx={x} cy={y} rx={maxR * e} ry={maxR * e * tilt} fill="none" stroke={`rgba(${color},${(1 - t) * 0.9})`} strokeWidth={(1 - t) * 26 + 2} />
        );
      })}
    </svg>
  );
};

/** Hit spark burst: flash + spikes + gravity sparks. */
export const ImpactBurst: React.FC<{ at: number; x: number; y: number; color?: string; size?: number; seed?: number; dur?: number }> = ({
  at, x, y, color = '255,230,170', size = 1, seed = 1, dur = 16,
}) => {
  const frame = useCurrentFrame();
  const d = frame - at;
  if (d < 0 || d > dur) return null;
  const t = d / dur;
  const spikes = 14;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      <defs>
        <radialGradient id={`ib${seed}`}>
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.3" stopColor={`rgb(${color})`} stopOpacity="0.7" />
          <stop offset="1" stopColor={`rgb(${color})`} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={(120 + 240 * ease.outCubic(t)) * size} fill={`url(#ib${seed})`} opacity={1 - t} />
      {Array.from({ length: spikes }, (_, i) => {
        const a = (i / spikes) * 360 + hash(seed + i) * 20;
        const L = (90 + hash(seed * 3 + i) * 220) * size * ease.outExpo(clamp(t * 2.2));
        const w = (10 + hash(i) * 8) * size * (1 - t);
        const p0 = polar(a, 20 * size);
        const p1 = polar(a, L);
        const n = polar(a + 90, w);
        return <path key={i} d={`M${x + p0.x + n.x},${y + p0.y + n.y} L${x + p1.x},${y + p1.y} L${x + p0.x - n.x},${y + p0.y - n.y}Z`} fill={`rgba(${color},${(1 - t) * 0.95})`} />;
      })}
      {Array.from({ length: 22 }, (_, i) => {
        const a = hash(seed * 9 + i) * TAU;
        const sp = (6 + hash(seed + i * 7) * 22) * size;
        const px = x + Math.cos(a) * sp * d * 1.2;
        const py = y + Math.sin(a) * sp * d * 1.2 + 0.9 * d * d;
        return <circle key={i} cx={px} cy={py} r={(2 + hash(i) * 3.5) * (1 - t)} fill={`rgba(${color},${1 - t})`} />;
      })}
    </svg>
  );
};

export const EnergyOrb: React.FC<{ x: number; y: number; r?: number; color?: string; core?: string; swirl?: number }> = ({
  x, y, r = 60, color = '120,220,255', core = '255,255,255', swirl = 1,
}) => {
  const frame = useCurrentFrame();
  const pulse = 1 + 0.08 * Math.sin(frame * 0.4);
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      <defs>
        <radialGradient id={`eo${Math.round(x)}${Math.round(y)}`}>
          <stop offset="0" stopColor={`rgb(${core})`} stopOpacity="1" />
          <stop offset="0.25" stopColor={`rgb(${color})`} stopOpacity="0.9" />
          <stop offset="0.6" stopColor={`rgb(${color})`} stopOpacity="0.25" />
          <stop offset="1" stopColor={`rgb(${color})`} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r * 3.2 * pulse} fill={`url(#eo${Math.round(x)}${Math.round(y)})`} />
      {Array.from({ length: 5 }, (_, i) => {
        const a = frame * 6 * swirl + i * 72;
        const p0 = polar(a, r * 0.5);
        const p1 = polar(a + 110, r * 1.4);
        const p2 = polar(a + 200, r * 0.9);
        return <path key={i} d={`M${x + p0.x},${y + p0.y} Q${x + p1.x},${y + p1.y} ${x + p2.x},${y + p2.y}`} stroke={`rgba(${core},0.7)`} strokeWidth={3} fill="none" strokeLinecap="round" />;
      })}
    </svg>
  );
};

/** Tapered, fading ribbon through a list of points (newest first), e.g. a blade arc. */
export const Trail: React.FC<{ points: Vec[]; color?: string; width?: number; opacity?: number }> = ({ points, color = '255,255,255', width = 26, opacity = 1 }) => {
  if (points.length < 2) return null;
  const n = points.length;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      {points.slice(0, -1).map((p, i) => {
        const q = points[i + 1];
        const w0 = width * (1 - i / n);
        const w1 = width * (1 - (i + 1) / n);
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const l = Math.hypot(dx, dy) || 1;
        const nx = -dy / l;
        const ny = dx / l;
        const o = opacity * Math.pow(1 - i / n, 1.4);
        const d = `M${p.x + nx * w0},${p.y + ny * w0} L${q.x + nx * w1},${q.y + ny * w1} L${q.x - nx * w1},${q.y - ny * w1} L${p.x - nx * w0},${p.y - ny * w0}Z`;
        return (
          <g key={i}>
            <path d={d} fill={`rgba(${color},${o * 0.35})`} transform={`translate(${p.x} ${p.y}) scale(1.5) translate(${-p.x} ${-p.y})`} />
            <path d={d} fill={`rgba(${color},${o})`} />
          </g>
        );
      })}
    </svg>
  );
};
export const _vv = v;
export const _d = DEG;
