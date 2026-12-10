// Ma Da v001 signature abilities (proposed lore — unapproved) with procedural water VFX.
import React from 'react';
import { TAU, clamp, sstep } from '../../core/math';
import { AbilityDef, VfxCtx } from '../../core/types';
import { Glow, Ring, env, f2, particles, rnd, waveD } from '../../core/vfx';

const WaterHand: React.FC<{ id: string; x: number; y: number; h: number; s: number; ph: number; t: number; op: number }> = ({ id, x, y, h, s, ph, t, op }) => {
  const N = 9, pts: [number, number][] = [];
  for (let i = 0; i < N; i++) pts.push([x + Math.sin(t * 0.13 + ph + i * 0.65) * 7 * s * (i / N) + Math.sin(ph) * 10 * (i / N), y - h * (i / (N - 1))]);
  const w = (i: number) => (9 - 3.5 * (i / N)) * s;
  const L = pts.map((p, i) => `${f2(p[0] - w(i))},${f2(p[1])}`), R = pts.map((p, i) => `${f2(p[0] + w(i))},${f2(p[1])}`).reverse();
  const palm = pts[N - 1];
  const fingers = Array.from({ length: 5 }, (_, i) => {
    const a = -Math.PI / 2 + (i - 2) * 0.42, len = (i === 0 || i === 4 ? 17 : 24) * s * (0.8 + 0.2 * Math.sin(t * 0.2 + i + ph));
    const curl = (i - 2) * 0.15 + Math.sin(t * 0.17 + i) * 0.1;
    const bx = palm[0] + (i - 2) * 4.2 * s, by = palm[1] - 4 * s;
    return `M${f2(bx)},${f2(by)}Q${f2(bx + Math.cos(a) * len * 0.6)},${f2(by + Math.sin(a) * len * 0.6)} ${f2(bx + Math.cos(a + curl) * len)},${f2(by + Math.sin(a + curl) * len)}`;
  });
  return (
    <g opacity={op}>
      <defs><linearGradient id={id} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#1c6aa0" stopOpacity={0.35} /><stop offset="1" stopColor="#bff0ff" stopOpacity={0.8} /></linearGradient></defs>
      <path d={`M${L.join('L')}L${R.join('L')}Z`} fill={`url(#${id})`} stroke="#d8f6ff" strokeWidth={0.9} strokeOpacity={0.7} />
      <ellipse cx={f2(palm[0])} cy={f2(palm[1] - 3 * s)} rx={f2(8 * s)} ry={f2(7 * s)} fill="#a8e6ff" opacity={0.6} stroke="#e8fbff" strokeWidth={0.8} />
      {fingers.map((d, i) => <path key={i} d={d} fill="none" stroke="#bff0ff" strokeWidth={4.4 * s} strokeLinecap="round" opacity={0.7} />)}
      {fingers.map((d, i) => <path key={'h' + i} d={d} fill="none" stroke="#fff" strokeWidth={1} strokeLinecap="round" opacity={0.7} />)}
      <path d={`M${f2(pts[2][0] - w(2) * 0.4)},${f2(pts[2][1])}L${f2(pts[7][0] - w(7) * 0.4)},${f2(pts[7][1])}`} stroke="#fff" strokeWidth={1.2} opacity={0.5} />
    </g>
  );
};
const pool = (c: VfxCtx, p: { x: number; y: number }, R: number, op: number, top: boolean) => (
  <g opacity={op}>
    <defs><radialGradient id={`${c.uid}-pool${top ? 't' : 'b'}`}><stop offset="0" stopColor="#0a2a3a" stopOpacity={0.9} /><stop offset="0.75" stopColor="#1c5a78" stopOpacity={0.75} /><stop offset="1" stopColor="#7cc8e6" stopOpacity={0.15} /></radialGradient></defs>
    {!top && <ellipse cx={p.x} cy={p.y} rx={R} ry={R * c.groundSquash} fill={`url(#${c.uid}-poolb)`} />}
    {[0, 1, 2, 3].map((i) => { const k = (c.f * 0.02 + i / 4) % 1; return <Ring key={i} cx={p.x} cy={p.y} r={R * (0.25 + k * 0.85)} sq={c.groundSquash} stroke="#cdf3ff" w={1.6 * (1 - k) + 0.4} op={(1 - k) * 0.8} />; })}
    {top && <path d={`M${f2(p.x - R)},${f2(p.y)} A${f2(R)},${f2(R * c.groundSquash)} 0 0 0 ${f2(p.x + R)},${f2(p.y)}`} fill="none" stroke="#e6fbff" strokeWidth={2} opacity={0.7} />}
  </g>
);

const emerge: AbilityDef = {
  id: 'underwater-emergence', name: 'Underwater Emergence', nameVi: 'Trồi lên từ nước', loreStatus: 'proposed',
  summary: 'She rises through the surface of any still water — puddle, well or river — and the water follows her up.',
  clip: 'sig1', dur: 70,
  behind: (c) => {
    const o = env(c.u, 0, 0.08, 0.85, 1), p = { x: 0, y: 0 };
    return <g>{pool(c, p, 120, o, false)}</g>;
  },
  front: (c) => {
    const o = env(c.u, 0, 0.08, 0.85, 1), r = clamp(c.u / 0.7);
    const col = env(c.u, 0.25, 0.45, 0.6, 0.8);
    return (
      <g>
        {pool(c, { x: 0, y: 0 }, 120, o, true)}
        <g opacity={col * 0.7}>
          <defs><linearGradient id={`${c.uid}-col`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#9fe2ff" stopOpacity={0.7} /><stop offset="1" stopColor="#9fe2ff" stopOpacity={0} /></linearGradient></defs>
          <path d={`M-50,2 Q-60,${f2(-100 * r)} -26,${f2(-250 * r)} L26,${f2(-250 * r)} Q60,${f2(-100 * r)} 50,2Z`} fill={`url(#${c.uid}-col)`} />
        </g>
        {particles(44, 14, (i, a, b, e) => {
          const k = clamp((c.f - 16 - b * 14) / 46);
          const vx = (a - 0.5) * 220, up = 160 + e * 200;
          return <circle cx={vx * k} cy={-(up * k - 260 * k * k * (0.6 + e * 0.5))} r={1.1 + e * 3} fill="#d8f6ff" opacity={Math.sin(Math.PI * clamp(k)) * 0.85 * o} />;
        })}
        {c.u > 0.45 && c.u < 0.9 && <path d={waveD(-70, 70, -3, 3, 0.2, c.f * 0.4)} fill="none" stroke="#e6fbff" strokeWidth={2} opacity={env(c.u, 0.45, 0.5, 0.7, 0.9)} />}
      </g>
    );
  },
};

const hands: AbilityDef = {
  id: 'spectral-water-hands', name: 'Spectral Water Hands', nameVi: 'Bàn tay nước', loreStatus: 'proposed',
  summary: 'Pale hands of living water reach up from the ground and clutch at ankles.',
  clip: 'sig2', dur: 80,
  behind: (c) => {
    const d = Math.sin((c.yaw * Math.PI) / 180) >= 0 ? 1 : -1;
    const g = c.sock.front ?? { x: d * 70, y: 0 };
    const on = env(c.u, 0.1, 0.3, 0.85, 1);
    return (
      <g>
        {pool(c, { x: g.x, y: g.y }, 190, on, false)}
        {[0, 2, 4].map((i) => <WaterHand key={i} id={`${c.uid}-wh${i}`} x={g.x + (i - 2.5) * 52} y={g.y - 2 + i} h={(70 + rnd(4, i) * 70) * sstep(0.1 + i * 0.03, 0.4 + i * 0.03, c.u)} s={0.9 + rnd(5, i) * 0.3} ph={i * 1.3} t={c.f} op={on * 0.9} />)}
      </g>
    );
  },
  front: (c) => {
    const d = Math.sin((c.yaw * Math.PI) / 180) >= 0 ? 1 : -1;
    const g = c.sock.front ?? { x: d * 70, y: 0 };
    const on = env(c.u, 0.1, 0.3, 0.85, 1);
    return (
      <g>
        {[1, 3, 5].map((i) => <WaterHand key={i} id={`${c.uid}-wh${i}`} x={g.x + (i - 2.5) * 52 + 14} y={g.y + 5 + i} h={(60 + rnd(7, i) * 90) * sstep(0.14 + i * 0.03, 0.44 + i * 0.03, c.u)} s={1 + rnd(6, i) * 0.35} ph={i * 0.9 + 2} t={c.f} op={on * 0.95} />)}
        <path d={`M${f2(g.x - 150)},${f2(g.y + 3)}h300`} stroke="#d8f6ff" strokeWidth={1.2} opacity={on * 0.4} />
        {particles(26, 21, (i, a, b, e) => { const k = ((c.f * (0.6 + e) + a * 80) % 80) / 80; return <circle cx={g.x + (a - 0.5) * 300} cy={g.y - k * (30 + b * 120)} r={1 + e * 1.8} fill="#e6fbff" opacity={(1 - k) * on * 0.7} />; })}
      </g>
    );
  },
};

const drown: AbilityDef = {
  id: 'drowning-illusion', name: 'Drowning Illusion', nameVi: 'Ảo giác chết đuối', loreStatus: 'proposed',
  summary: 'The air turns to cold water: sound drowns, light wavers, and pale faces drift past in the tide.',
  clip: 'sig3', dur: 90,
  behind: (c) => {
    const p = c.sock.chest ?? { x: 0, y: -170 };
    const lvl = sstep(0.1, 0.6, c.u), fade = 1 - sstep(0.85, 1, c.u);
    const top = 160 - lvl * 560;
    return (
      <g opacity={fade}>
        <defs><linearGradient id={`${c.uid}-dw`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a7ea0" stopOpacity={0.15} /><stop offset="1" stopColor="#06182a" stopOpacity={0.6} /></linearGradient></defs>
        <path d={`${waveD(p.x - 340, p.x + 340, top, 7, 0.03, c.f * 0.25, 50)} L${f2(p.x + 340)},180 L${f2(p.x - 340)},180Z`} fill={`url(#${c.uid}-dw)`} stroke="#bff0ff" strokeWidth={1.4} />
        {Array.from({ length: 7 }, (_, i) => <path key={i} d={waveD(p.x - 340, p.x + 340, top + 60 + i * 55, 5, 0.04 + i * 0.004, -c.f * 0.2 + i, 44)} fill="none" stroke="#9fe2ff" strokeWidth={1} opacity={lvl * 0.35} />)}
        {[0, 1, 2, 3].map((i) => {
          const k = ((c.f * 0.007 + i * 0.25) % 1), x = p.x + (i - 1.5) * 150 + Math.sin(c.f * 0.05 + i) * 20, y = 60 - k * 360;
          return (
            <g key={i} opacity={lvl * Math.sin(Math.PI * k) * 0.5} transform={`translate(${f2(x)} ${f2(y)}) rotate(${Math.sin(c.f * 0.04 + i) * 12})`}>
              <ellipse rx={20} ry={27} fill="#aac4d0" /><ellipse cx={-7} cy={-4} rx={3.6} ry={5} fill="#0a121a" /><ellipse cx={7} cy={-4} rx={3.6} ry={5} fill="#0a121a" /><ellipse cy={13} rx={4.6} ry={8 + Math.sin(c.f * 0.2 + i) * 2} fill="#0a121a" />
            </g>
          );
        })}
      </g>
    );
  },
  front: (c) => {
    const p = c.sock.chest ?? { x: 0, y: -170 };
    const lvl = sstep(0.1, 0.6, c.u), fade = 1 - sstep(0.85, 1, c.u);
    return (
      <g opacity={fade}>
        {[0, 1, 2].map((i) => { const k = clamp((c.u - 0.15 - i * 0.12) / 0.5); return k > 0 && k < 1 ? <Ring key={i} cx={p.x} cy={p.y} r={30 + k * 300} sq={0.9} stroke="#8fd8f2" w={2} op={(1 - k) * 0.6} dash="10 6" /> : null; })}
        {particles(38, 3, (i, a, b, e) => { const k = ((c.f * (0.5 + e * 0.8) + b * 400) % 400) / 400; return <circle cx={p.x + (a - 0.5) * 520 + Math.sin(c.f * 0.07 + i) * 8} cy={150 - k * 480} r={1.2 + e * 4} fill="none" stroke="#e6fbff" strokeWidth={1} opacity={lvl * 0.75} />; })}
        <rect x={p.x - 360} y={-420} width={720} height={620} fill="#0a3a52" opacity={lvl * 0.12} />
        {c.sock.mouth && c.u > 0.15 && <path d={`M${f2(c.sock.mouth.x)},${f2(c.sock.mouth.y)}q4,24 -2,${40 + (c.f * 2) % 14}`} stroke="#bff0ff" strokeWidth={3} fill="none" opacity={lvl * 0.7} strokeLinecap="round" />}
        <Glow id={`${c.uid}-dg`} cx={p.x} cy={p.y} r={200} color="#4fb4d8" op={lvl * 0.2} />
      </g>
    );
  },
};

export const abilities: Record<string, AbilityDef> = { [emerge.id]: emerge, [hands.id]: hands, [drown.id]: drown };
export const abilityOrder = [emerge.id, hands.id, drown.id];
export const _ = TAU;
