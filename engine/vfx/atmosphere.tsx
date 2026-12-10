// Atmospheric + lighting systems. All frame-derived; no runtime randomness.
import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { DEG, TAU, clamp, hash, noise1, rng, wrap, Vec } from '../core/math';
import { W, H } from '../theme';

export const Vignette: React.FC<{ strength?: number; color?: string; inner?: number }> = ({ strength = 0.7, color = '0,0,0', inner = 0.45 }) => (
  <AbsoluteFill
    style={{ background: `radial-gradient(ellipse 75% 62% at 50% 50%, rgba(${color},0) ${inner * 100}%, rgba(${color},${strength}) 100%)` }}
  />
);

/** Cheap animated film grain: a procedurally generated noise tile hopped around each frame. */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.16 }) => {
  const frame = useCurrentFrame();
  const url = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    const img = g.createImageData(256, 256);
    const r = rng(7);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 90 + r() * 120;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL();
  }, []);
  const ox = Math.floor(hash(frame * 3 + 1) * 256);
  const oy = Math.floor(hash(frame * 3 + 2) * 256);
  return (
    <AbsoluteFill
      style={{ backgroundImage: `url(${url})`, backgroundPosition: `${ox}px ${oy}px`, mixBlendMode: 'overlay', opacity }}
    />
  );
};

export const Letterbox: React.FC<{ size?: number }> = ({ size = 0 }) =>
  size > 0 ? (
    <>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: size, background: '#000' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: size, background: '#000' }} />
    </>
  ) : null;

/** Colour grade: a shadow/highlight split-tone using blend modes. */
export const ColorGrade: React.FC<{ shadow?: string; highlight?: string; opacity?: number }> = ({
  shadow = '#0a1030',
  highlight = '#ff9a5a',
  opacity = 0.35,
}) => (
  <>
    <AbsoluteFill style={{ background: shadow, mixBlendMode: 'multiply', opacity: opacity * 1.3 }} />
    <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 20%, ${highlight})`, mixBlendMode: 'soft-light', opacity }} />
  </>
);

/** Drifting volumetric fog banks (stacked radial gradients). */
export const Fog: React.FC<{ color?: string; density?: number; speed?: number; seed?: number; y0?: number; y1?: number; count?: number }> = ({
  color = '170,190,230',
  density = 0.25,
  speed = 0.4,
  seed = 1,
  y0 = 900,
  y1 = 1800,
  count = 7,
}) => {
  const frame = useCurrentFrame();
  const banks = useMemo(() => {
    const r = rng(seed * 991);
    return Array.from({ length: count }, () => ({
      x: r() * W, y: y0 + r() * (y1 - y0), w: 700 + r() * 800, h: 220 + r() * 240, s: (0.3 + r()) * (r() < 0.5 ? -1 : 1), a: 0.5 + r() * 0.5, ph: r() * 9,
    }));
  }, [seed, y0, y1, count]);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {banks.map((b, i) => {
        const x = wrap(b.x + frame * speed * b.s * 2 + W, W + b.w) - b.w / 2;
        const breathe = 0.75 + 0.25 * Math.sin(frame * 0.02 + b.ph);
        return (
          <div
            key={i}
            style={{
              position: 'absolute', left: x - b.w / 2, top: b.y - b.h / 2, width: b.w, height: b.h,
              background: `radial-gradient(ellipse at center, rgba(${color},${density * b.a * breathe}) 0%, rgba(${color},0) 68%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const Rain: React.FC<{ count?: number; angle?: number; speed?: number; color?: string; opacity?: number; seed?: number; length?: number }> = ({
  count = 170, angle = 12, speed = 46, color = '190,210,255', opacity = 0.4, seed = 3, length = 70,
}) => {
  const frame = useCurrentFrame();
  const drops = useMemo(() => {
    const r = rng(seed * 313);
    return Array.from({ length: count }, () => ({ x: r() * (W + 400) - 200, y: r() * H, l: 0.5 + r(), s: 0.7 + r() * 0.6, a: 0.3 + r() * 0.7 }));
  }, [count, seed]);
  const dx = Math.sin(angle * DEG);
  const dy = Math.cos(angle * DEG);
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      {drops.map((d, i) => {
        const t = wrap(d.y + frame * speed * d.s, H + 200) - 100;
        const x = d.x - (t - d.y) * dx * 0.0 - t * dx * 0.3;
        const len = length * d.l;
        return <line key={i} x1={x} y1={t} x2={x - dx * len} y2={t - dy * len} stroke={`rgba(${color},${opacity * d.a})`} strokeWidth={1.4 + d.l} strokeLinecap="round" />;
      })}
    </svg>
  );
};

export type ParticleKind = 'ember' | 'dust' | 'wisp' | 'snow' | 'spark';
export const Particles: React.FC<{
  kind?: ParticleKind; count?: number; color?: string; seed?: number; speed?: number; size?: number; opacity?: number; area?: [number, number, number, number];
}> = ({ kind = 'dust', count = 60, color = '255,180,90', seed = 5, speed = 1, size = 1, opacity = 1, area = [0, 0, W, H] }) => {
  const frame = useCurrentFrame();
  const ps = useMemo(() => {
    const r = rng(seed * 77 + 3);
    return Array.from({ length: count }, () => ({ x: r(), y: r(), z: 0.3 + r() * 0.9, ph: r() * TAU, f: 0.01 + r() * 0.03 }));
  }, [count, seed]);
  const [ax, ay, aw, ah] = area;
  const up = kind === 'ember' || kind === 'wisp' || kind === 'spark' ? -1 : kind === 'snow' ? 1 : 0.15;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      <defs>
        <radialGradient id={`pg-${kind}-${seed}`}>
          <stop offset="0" stopColor={`rgb(${color})`} stopOpacity="1" />
          <stop offset="0.35" stopColor={`rgb(${color})`} stopOpacity="0.45" />
          <stop offset="1" stopColor={`rgb(${color})`} stopOpacity="0" />
        </radialGradient>
      </defs>
      {ps.map((p, i) => {
        const prog = wrap(p.y + (frame * speed * p.z * 0.0022 * up), 1);
        const x = ax + wrap(p.x + noise1(frame * p.f + p.ph, i) * 0.04 + frame * speed * 0.0003 * p.z, 1) * aw + Math.sin(frame * p.f * 3 + p.ph) * 14 * p.z;
        const y = ay + prog * ah;
        const fadeEdge = Math.min(1, prog * 5, (1 - prog) * 5);
        const tw = kind === 'ember' || kind === 'spark' ? 0.5 + 0.5 * Math.sin(frame * 0.3 + p.ph * 3) : 0.7 + 0.3 * Math.sin(frame * 0.07 + p.ph);
        const r = (kind === 'wisp' ? 16 : kind === 'dust' ? 5 : kind === 'snow' ? 4 : 7) * p.z * size;
        return <circle key={i} cx={x} cy={y} r={r} fill={`url(#pg-${kind}-${seed})`} opacity={clamp(fadeEdge * tw * opacity)} />;
      })}
    </svg>
  );
};

/** A directional light cone (flashlight / lantern beam) with drifting dust inside it. */
export const LightCone: React.FC<{
  origin: Vec; angle?: number; length?: number; spread?: number; color?: string; intensity?: number; flicker?: number; dust?: boolean;
}> = ({ origin, angle = 0, length = 900, spread = 150, color = '255,236,190', intensity = 0.7, flicker = 0.05, dust = true }) => {
  const frame = useCurrentFrame();
  const fl = 1 - flicker * (0.5 + 0.5 * noise1(frame * 0.7, 4)) - (hash(Math.floor(frame / 2)) > 0.97 ? 0.25 : 0);
  const id = `lc-${Math.round(origin.x)}-${Math.round(length)}`;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={`rgb(${color})`} stopOpacity={intensity * fl} />
          <stop offset="0.55" stopColor={`rgb(${color})`} stopOpacity={intensity * fl * 0.35} />
          <stop offset="1" stopColor={`rgb(${color})`} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id + 'g'}>
          <stop offset="0" stopColor={`rgb(${color})`} stopOpacity={0.9 * fl} />
          <stop offset="1" stopColor={`rgb(${color})`} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={`translate(${origin.x} ${origin.y}) rotate(${angle})`}>
        <path d={`M0,-6 L${length},${-spread * 1.5} L${length},${spread * 1.5} L0,6Z`} fill={`url(#${id})`} opacity={0.45} />
        <path d={`M0,-4 L${length * 0.85},${-spread} L${length * 0.85},${spread} L0,4Z`} fill={`url(#${id})`} />
        <path d={`M0,-3 L${length * 0.6},${-spread * 0.45} L${length * 0.6},${spread * 0.45} L0,3Z`} fill={`url(#${id})`} opacity={0.8} />
        <circle r={46} fill={`url(#${id}g)`} />
        {dust &&
          Array.from({ length: 26 }, (_, i) => {
            const t = wrap(hash(i * 5) + frame * 0.0016 * (0.5 + hash(i)), 1);
            const px = t * length * 0.9;
            const py = (hash(i * 9 + 1) * 2 - 1) * spread * t * 0.9 + Math.sin(frame * 0.04 + i) * 8;
            return <circle key={i} cx={px} cy={py} r={1.5 + hash(i + 4) * 2.2} fill={`rgba(${color},${0.55 * (1 - t)})`} />;
          })}
      </g>
    </svg>
  );
};

export const PointLight: React.FC<{ x: number; y: number; radius?: number; color?: string; intensity?: number; flicker?: number; seed?: number }> = ({
  x, y, radius = 400, color = '255,170,80', intensity = 0.7, flicker = 0.2, seed = 1,
}) => {
  const frame = useCurrentFrame();
  const f = 1 - flicker * (0.5 + 0.5 * noise1(frame * 0.55 + seed * 10, seed)) - (flicker > 0.1 && hash(Math.floor(frame / 3) + seed) > 0.96 ? 0.2 : 0);
  return (
    <div
      style={{
        position: 'absolute', left: x - radius, top: y - radius, width: radius * 2, height: radius * 2, mixBlendMode: 'screen',
        background: `radial-gradient(circle, rgba(${color},${intensity * f}) 0%, rgba(${color},${intensity * f * 0.35}) 35%, rgba(${color},0) 70%)`,
      }}
    />
  );
};

/** Slanted volumetric god rays from a source point. */
export const GodRays: React.FC<{ x?: number; y?: number; color?: string; opacity?: number; count?: number; spread?: number; angle?: number; length?: number; seed?: number }> = ({
  x = 540, y = -100, color = '200,220,255', opacity = 0.18, count = 9, spread = 80, angle = 90, length = 2200, seed = 2,
}) => {
  const frame = useCurrentFrame();
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      <defs>
        <linearGradient id={`gr${seed}`} x1="0" x2="1">
          <stop offset="0" stopColor={`rgb(${color})`} stopOpacity="1" />
          <stop offset="1" stopColor={`rgb(${color})`} stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        {Array.from({ length: count }, (_, i) => {
          const a = ((i / (count - 1)) * 2 - 1) * spread + noise1(frame * 0.01 + i, seed) * 4;
          const w = 0.012 + hash(i + seed * 3) * 0.05;
          const o = opacity * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(frame * 0.03 + i * 1.7)));
          return <path key={i} d={`M0,0 L${length},${Math.tan((a - w * 100) * DEG) * length} L${length},${Math.tan((a + w * 100) * DEG) * length}Z`} fill={`url(#gr${seed})`} opacity={o} />;
        })}
      </g>
    </svg>
  );
};

/** Full-frame flash overlay with decaying strobe. */
export const Flash: React.FC<{ at: number; dur?: number; color?: string; peak?: number }> = ({ at, dur = 8, color = '255,255,255', peak = 0.9 }) => {
  const frame = useCurrentFrame();
  const d = frame - at;
  if (d < 0 || d > dur) return null;
  const o = peak * Math.pow(1 - d / dur, 2) * (d % 4 === 3 ? 0.55 : 1);
  return <AbsoluteFill style={{ background: `rgba(${color},${o})`, mixBlendMode: 'screen' }} />;
};

/** Wraps children with an RGB-split / slice-shift glitch during the given [start,dur] windows. */
export const GlitchWrap: React.FC<{ windows: [number, number][]; children: React.ReactNode; amp?: number }> = ({ windows, children, amp = 28 }) => {
  const frame = useCurrentFrame();
  const active = windows.find(([s, d]) => frame >= s && frame < s + d);
  if (!active) return <AbsoluteFill>{children}</AbsoluteFill>;
  const k = frame * 7;
  const bands = [0, 1, 2, 3].map((i) => {
    const top = hash(k + i * 31) * 85;
    const h = 4 + hash(k + i * 17) * 14;
    return { top, h, dx: (hash(k + i * 5) - 0.5) * amp * 3 };
  });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${-amp * 0.25}px)`, filter: 'saturate(1.3)' }}>{children}</AbsoluteFill>
      {bands.map((b, i) => (
        <AbsoluteFill key={i} style={{ clipPath: `inset(${b.top}% 0 ${100 - b.top - b.h}% 0)`, transform: `translateX(${b.dx}px)` }}>
          {children}
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};
