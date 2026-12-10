// Kuchisake-onna v001 signature abilities (proposed lore — unapproved) with procedural VFX.
import React from 'react';
import { TAU, clamp, lerp, sstep } from '../../core/math';
import { AbilityDef, VfxCtx } from '../../core/types';
import { Glow, Ring, env, f2, particles, poly, rnd, shardD, waveD } from '../../core/vfx';

const dirOf = (c: VfxCtx) => (Math.sin((c.yaw * Math.PI) / 180) >= 0 ? 1 : -1);
const DX = 170;

/** one antique mirror portal: elliptical silvered glass in a thorned dark frame, cracks and a faint reflected figure */
const Mirror: React.FC<{ id: string; x: number; y: number; open: number; seed: number; glow: number; t: number }> = ({ id, x, y, open, seed, glow, t }) => {
  if (open <= 0.01) return null;
  const rx = 50 * open, ry = 118 * Math.min(1, open * 1.4);
  const thorns = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * TAU, r0 = 1.0, r1 = 1.1 + rnd(seed, i) * 0.28;
    const x0 = x + Math.cos(a) * rx * r0, y0 = y + Math.sin(a) * ry * r0;
    const x1 = x + Math.cos(a + 0.12) * rx * r1, y1 = y + Math.sin(a + 0.12) * ry * r1;
    const x2 = x + Math.cos(a + 0.22) * rx * r0, y2 = y + Math.sin(a + 0.22) * ry * r0;
    return <path key={i} d={poly([[x0, y0], [x1, y1], [x2, y2]])} fill="#1a1028" stroke="#6bdcff" strokeWidth={0.8} strokeOpacity={0.7} />;
  });
  return (
    <g opacity={clamp(open * 1.4)}>
      <Glow id={`${id}-halo`} cx={x} cy={y} r={ry * 1.25} color="#58d6ff" op={0.55 * glow} sq={0.85} />
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e6fbff" /><stop offset="0.35" stopColor="#7ad0f0" /><stop offset="0.7" stopColor="#25507e" /><stop offset="1" stopColor="#0b1030" />
        </linearGradient>
        <clipPath id={`${id}-c`}><ellipse cx={x} cy={y} rx={rx} ry={ry} /></clipPath>
      </defs>
      {thorns}
      <ellipse cx={x} cy={y} rx={rx * 1.07} ry={ry * 1.04} fill="#140c22" stroke="#07030c" strokeWidth={2} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id}-g)`} />
      <g clipPath={`url(#${id}-c)`}>
        <path d={poly([[x - rx, y - ry * 0.2 + t * 0.4 % 30], [x - rx * 0.1, y - ry], [x + rx * 0.15, y - ry], [x - rx, y + ry * 0.25 + t * 0.4 % 30]])} fill="#fff" opacity={0.4} />
        <path d={poly([[x + rx * 0.2, y + ry], [x + rx, y - ry * 0.3], [x + rx, y + ry * 0.05], [x + rx * 0.5, y + ry]])} fill="#fff" opacity={0.18} />
        {/* faint reflected hooded figure */}
        <ellipse cx={x} cy={y - ry * 0.42} rx={rx * 0.22} ry={ry * 0.1} fill="#0a0a1c" opacity={0.45} />
        <path d={poly([[x - rx * 0.5, y + ry], [x - rx * 0.28, y - ry * 0.3], [x + rx * 0.28, y - ry * 0.3], [x + rx * 0.5, y + ry]])} fill="#0a0a1c" opacity={0.4} />
        {Array.from({ length: 7 }, (_, i) => { const a = rnd(seed, i, 4) * TAU, l = rx * (0.5 + rnd(seed, i, 5)); return <path key={i} d={`M${f2(x)},${f2(y)}l${f2(Math.cos(a) * l)},${f2(Math.sin(a) * l * 2.2)}`} stroke="#fff" strokeWidth={0.7} opacity={0.75} />; })}
      </g>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="none" stroke="#bff3ff" strokeWidth={1.6} opacity={0.9} />
    </g>
  );
};

const mirror: AbilityDef = {
  id: 'mirror-step', name: 'Reflection Step', nameVi: 'Bước qua gương', loreStatus: 'proposed',
  summary: 'She steps into any reflective surface and exits from another, shedding glass shards.',
  clip: 'sig1', dur: 60,
  alpha: (u) => (u < 0.28 ? 1 : u < 0.42 ? 1 - (u - 0.28) / 0.14 : u < 0.56 ? 0 : u < 0.74 ? (u - 0.56) / 0.18 : 1),
  offset: (u, d) => ({ x: u < 0.5 ? 0 : d * DX, y: 0 }),
  behind: (c) => {
    const d = dirOf(c), p = c.sock.chest ?? { x: 0, y: -170 };
    const o1 = env(c.u, 0.0, 0.2, 0.5, 0.68), o2 = env(c.u, 0.44, 0.6, 0.88, 1.0);
    return (
      <g>
        <Mirror id={`${c.uid}-m1`} x={p.x - d * 6} y={p.y} open={o1} seed={3} glow={1} t={c.f} />
        <Mirror id={`${c.uid}-m2`} x={p.x + d * DX - d * 6} y={p.y} open={o2} seed={11} glow={1} t={c.f} />
      </g>
    );
  },
  front: (c) => {
    const d = dirOf(c), p = c.sock.chest ?? { x: 0, y: -170 };
    const out = clamp((c.u - 0.26) / 0.22), inn = clamp((c.u - 0.56) / 0.2);
    const sh = particles(26, 5, (i, a, b, e) => {
      const sx = p.x + (a - 0.5) * 90, sy = p.y + (b - 0.5) * 230;
      const e1 = sstep(0, 1, clamp(out * 1.3 - e * 0.3)), e2 = sstep(0, 1, clamp(inn * 1.3 - e * 0.3));
      let x = sx, y = sy, v = 0;
      if (out > 0 && inn <= 0) { x = lerp(sx, p.x - d * 6, e1); y = lerp(sy, p.y, e1); v = Math.sin(Math.PI * clamp(out)) * 0.95; }
      else if (inn > 0) { x = lerp(p.x + d * DX, p.x + d * DX + (a - 0.5) * 120, 1 - e2) ; y = lerp(p.y, sy, e2); const tx = p.x + d * DX; x = lerp(tx, tx + (a - 0.5) * 90, e2); v = Math.sin(Math.PI * clamp(inn)) * 0.95; }
      return <path d={shardD(x, y, 5 + e * 8, e * 6 + c.f * 0.1 * (b - 0.5), i)} fill="#bff0ff" stroke="#fff" strokeWidth={0.6} opacity={v} />;
    });
    return <g>{sh}</g>;
  },
};

const pursuit: AbilityDef = {
  id: 'relentless-pursuit', name: 'Relentless Pursuit', nameVi: 'Truy đuổi không ngừng', loreStatus: 'proposed',
  summary: 'She never seems to run, yet the distance is always shorter. Crimson afterimages mark where she was.',
  clip: 'sig2', dur: 72, weapon: 'drawn',
  echoes: [
    { lag: 3, alpha: 0.5, tint: '#ff2a4a' }, { lag: 6, alpha: 0.36, tint: '#b0123a' }, { lag: 10, alpha: 0.24, tint: '#5a0a2a' }, { lag: 15, alpha: 0.13, tint: '#1c0714' },
  ],
  behind: (c) => {
    const d = dirOf(c), a = env(c.u, 0, 0.1, 0.86, 1);
    return (
      <g opacity={a}>
        <ellipse cx={-d * 60} cy={2} rx={170} ry={14} fill="#1a0510" opacity={0.55} />
        {particles(26, 9, (i, r1, r2, r3) => {
          const y = -330 + r1 * 330, len = 60 + r2 * 190, x = -d * ((c.f * (14 + r3 * 14) + r2 * 400) % 520) + d * 60;
          return <path d={`M${f2(x)},${f2(y)}h${f2(-d * len)}`} stroke={r3 > 0.5 ? '#ff4a66' : '#3a0c22'} strokeWidth={1 + r2 * 2.2} opacity={0.35 + r3 * 0.4} strokeLinecap="round" />;
        })}
        {particles(14, 21, (i, r1, r2) => <ellipse cx={-d * ((c.f * 7 + r1 * 300) % 300)} cy={-r2 * 20} rx={26 + r1 * 30} ry={3 + r2 * 4} fill="#5b0a24" opacity={0.3} />)}
      </g>
    );
  },
  front: (c) => {
    const a = env(c.u, 0, 0.1, 0.86, 1), d = dirOf(c);
    const eL = c.sock.eyeL, eR = c.sock.eyeR;
    if (!eL || !eR) return null;
    return (
      <g opacity={a}>
        {[eL, eR].map((e, i) => (
          <g key={i}>
            <path d={`M${f2(e.x)},${f2(e.y)} L${f2(e.x - d * (70 + 20 * Math.sin(c.f * 0.6 + i)))},${f2(e.y - 5)} L${f2(e.x - d * 8)},${f2(e.y + 2)}Z`} fill="#ff2347" opacity={0.7} />
            <ellipse cx={e.x} cy={e.y} rx={4.8} ry={2.4} fill="#ffd5dc" opacity={0.9} />
            <Glow id={`${c.uid}-eg${i}`} cx={e.x} cy={e.y} r={22} color="#ff2347" op={0.9} />
          </g>
        ))}
      </g>
    );
  },
};

const hush: AbilityDef = {
  id: 'hush', name: 'Hush', nameVi: 'Lời nguyền câm lặng', loreStatus: 'proposed',
  summary: 'An expanding dome of stitched silence swallows speech, footsteps and screams.',
  clip: 'sig3', dur: 90,
  behind: (c) => {
    const p = c.sock.chest ?? { x: 0, y: -170 };
    const grow = sstep(0.38, 0.62, c.u) * 1.0, fade = 1 - sstep(0.86, 1, c.u);
    const R = 40 + grow * 250;
    const rows = Array.from({ length: 9 }, (_, i) => i);
    return (
      <g opacity={fade * (c.u > 0.3 ? 1 : 0)}>
        <defs><radialGradient id={`${c.uid}-hd`}><stop offset="0" stopColor="#1a0a2a" stopOpacity={0.05} /><stop offset="0.7" stopColor="#1a0a2a" stopOpacity={0.35} /><stop offset="1" stopColor="#05020c" stopOpacity={0.75} /></radialGradient></defs>
        <ellipse cx={p.x} cy={p.y} rx={R} ry={R * 0.9} fill={`url(#${c.uid}-hd)`} />
        {rows.map((i) => {
          const yy = p.y + (i - 4) * 30, half = Math.sqrt(Math.max(0, R * R * 0.8 - (yy - p.y) ** 2));
          const calm = clamp((c.u - 0.4) * 2.4);
          const amp = 11 * (1 - calm) * (0.5 + rnd(4, i));
          return <path key={i} d={waveD(p.x - half, p.x + half, yy, amp, 0.09 + i * 0.006, c.f * 0.35 + i, 46)} fill="none" stroke="#b79cff" strokeWidth={1.3} opacity={0.5 - calm * 0.25} />;
        })}
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * TAU + c.f * 0.012, r = R * 0.8, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * 0.9;
          return (
            <g key={i} opacity={grow}>
              <ellipse cx={x} cy={y} rx={13} ry={5.5} fill="#3a0a1a" stroke="#c4a0ff" strokeWidth={0.9} />
              {[-8, -4, 0, 4, 8].map((s) => <path key={s} d={`M${f2(x + s)},${f2(y - 7)}v14`} stroke="#d8c8ff" strokeWidth={1} />)}
            </g>
          );
        })}
      </g>
    );
  },
  front: (c) => {
    const p = c.sock.chest ?? { x: 0, y: -170 };
    const pulses = [0, 1, 2].map((i) => {
      const k = clamp((c.u - 0.42 - i * 0.07) / 0.4);
      return k > 0 && k < 1 ? <Ring key={i} cx={p.x} cy={p.y} r={30 + k * 290} sq={0.9} stroke={i === 0 ? '#d8c8ff' : '#7f5bd6'} w={3 - i * 0.7} op={(1 - k) * 0.85} /> : null;
    });
    const mouth = c.sock.mouth;
    return (
      <g>
        {pulses}
        {mouth && c.u > 0.3 && c.u < 0.7 && (
          <g opacity={env(c.u, 0.3, 0.4, 0.55, 0.7)}>
            <Glow id={`${c.uid}-mg`} cx={mouth.x} cy={mouth.y} r={34} color="#b79cff" op={0.8} />
            {[0, 1, 2].map((i) => <path key={i} d={`M${f2(mouth.x - 14 - i * 9)},${f2(mouth.y - 4 + i * 4)}q${f2(-6 - i * 2)},4 ${f2(-14 - i * 3)},0`} fill="none" stroke="#e8dcff" strokeWidth={1.2} opacity={0.7 - i * 0.2} />)}
          </g>
        )}
        {particles(30, 31, (i, a, b, e) => {
          const k = clamp((c.u - 0.45) / 0.5);
          return <circle cx={p.x + (a - 0.5) * 460} cy={p.y + 140 - ((c.f * (0.4 + e * 0.8) + b * 300) % 300)} r={0.8 + e * 1.8} fill="#cdbbff" opacity={k * (1 - sstep(0.8, 1, c.u)) * 0.7} />;
        })}
      </g>
    );
  },
};

export const abilities: Record<string, AbilityDef> = { [mirror.id]: mirror, [pursuit.id]: pursuit, [hush.id]: hush };
export const abilityOrder = [mirror.id, pursuit.id, hush.id];
