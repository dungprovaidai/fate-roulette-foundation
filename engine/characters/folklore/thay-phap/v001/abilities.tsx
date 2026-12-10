// Thầy pháp v001 signature abilities (proposed lore — unapproved) with procedural ritual VFX.
import React from 'react';
import { TAU, clamp, sstep } from '../../core/math';
import { AbilityDef, VfxCtx } from '../../core/types';
import { Glow, Ring, env, f2, glyphD, particles, rnd, waveD } from '../../core/vfx';

const Charm: React.FC<{ x: number; y: number; sx: number; seed: number; op: number; rot: number }> = ({ x, y, sx, seed, op, rot }) => (
  <g transform={`translate(${f2(x)} ${f2(y)}) rotate(${f2(rot)}) scale(${f2(Math.max(0.12, Math.abs(sx)))} 1)`} opacity={op}>
    <rect x={-8} y={-17} width={16} height={34} fill="#e9d27a" stroke="#7a2418" strokeWidth={1.1} />
    <rect x={-6} y={-15} width={12} height={30} fill="none" stroke="#b02a1c" strokeWidth={0.7} />
    <path d={glyphD(seed, 6)} transform="scale(0.9 2.2)" fill="none" stroke="#b02a1c" strokeWidth={0.9} strokeLinecap="round" />
    <rect x={-8} y={-17} width={16} height={34} fill="none" stroke="#ffe9a0" strokeWidth={0.6} opacity={0.6} />
  </g>
);
const charms = (c: VfxCtx, front: boolean) => {
  const p = c.sock.chest ?? { x: 0, y: -180 };
  const on = env(c.u, 0.18, 0.4, 0.82, 1), open = sstep(0.3, 0.55, c.u);
  return Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * TAU + c.f * 0.07;
    const s = Math.sin(a);
    if ((s > 0) !== front) return null;
    const R = 40 + open * 70;
    return <Charm key={i} x={p.x + Math.cos(a) * R} y={p.y + 10 + s * R * 0.32 - Math.sin(c.f * 0.1 + i) * 4 - open * ((i % 3) * 16 - 16)} sx={Math.abs(s) * 0.6 + 0.4} seed={i * 3 + 1} op={on} rot={Math.cos(a) * 8} />;
  });
};
const talis: AbilityDef = {
  id: 'protective-talismans', name: 'Protective Talismans', nameVi: 'Bùa hộ mệnh', loreStatus: 'proposed',
  summary: 'Charms leap from his sash and orbit him, weaving a golden ward that turns aside spiritual harm.',
  clip: 'sig1', dur: 84,
  behind: (c) => {
    const p = c.sock.chest ?? { x: 0, y: -180 };
    const dome = env(c.u, 0.3, 0.5, 0.82, 1);
    return (
      <g>
        <defs><radialGradient id={`${c.uid}-wd`}><stop offset="0" stopColor="#ffd870" stopOpacity={0.02} /><stop offset="0.8" stopColor="#ffd870" stopOpacity={0.2} /><stop offset="1" stopColor="#fff2b0" stopOpacity={0.6} /></radialGradient></defs>
        <ellipse cx={p.x} cy={p.y + 20} rx={150} ry={200} fill={`url(#${c.uid}-wd)`} opacity={dome} stroke="#ffe08a" strokeWidth={1.6} />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={waveD(p.x - 140 + i * 10, p.x + 140 - i * 10, p.y - 150 + i * 70, 0, 0, 0, 2)} stroke="#ffe08a" strokeWidth={0.8} opacity={dome * 0.35} />)}
        {charms(c, false)}
      </g>
    );
  },
  front: (c) => {
    const p = c.sock.chest ?? { x: 0, y: -180 };
    const on = env(c.u, 0.18, 0.4, 0.82, 1);
    return (
      <g>
        {charms(c, true)}
        {particles(28, 5, (i, a, b, e) => { const k = ((c.f * (0.5 + e) + a * 90) % 90) / 90; return <circle cx={p.x + Math.cos(a * TAU) * (50 + 90 * b)} cy={p.y + 90 - k * 260} r={0.9 + e * 1.8} fill="#ffe9a0" opacity={on * (1 - k) * 0.85} />; })}
        <Glow id={`${c.uid}-tg`} cx={p.x} cy={p.y} r={130} color="#ffd870" op={on * 0.25} />
      </g>
    );
  },
};

const trigram = (i: number) => [0, 1, 2].map((r) => ((i >> r) & 1) ? <rect key={r} x={-9} y={-5 + r * 4.5} width={18} height={2.2} /> : <g key={r}><rect x={-9} y={-5 + r * 4.5} width={7.6} height={2.2} /><rect x={1.4} y={-5 + r * 4.5} width={7.6} height={2.2} /></g>);
const seal: AbilityDef = {
  id: 'sealing-formation', name: 'Sealing Formation', nameVi: 'Trận pháp phong ấn', loreStatus: 'proposed',
  summary: 'He inscribes a bát-quái formation into the earth; light pillars rise and anything inside is bound.',
  clip: 'sig2', dur: 100,
  behind: (c) => {
    const o = env(c.u, 0.2, 0.4, 0.88, 1), draw = sstep(0.2, 0.6, c.u), sq = c.groundSquash;
    const R = 150;
    return (
      <g opacity={o}>
        <g transform={`scale(1 ${f2(sq)})`}>
          <circle r={R} fill="#ffb84a" opacity={0.08} />
          <circle r={R} fill="none" stroke="#ffd870" strokeWidth={3} pathLength={1} strokeDasharray={`${draw} 1`} />
          <circle r={R * 0.78} fill="none" stroke="#ff8a3a" strokeWidth={1.6} strokeDasharray="6 5" transform={`rotate(${f2(-c.f * 0.9)})`} />
          <circle r={R * 0.36} fill="none" stroke="#ffd870" strokeWidth={2} />
          <g transform={`rotate(${f2(c.f * 0.5)})`} opacity={draw}>
            {Array.from({ length: 8 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 45}) translate(0 ${-R * 0.9}) scale(1.35)`} fill="#ffd870">{trigram(i)}</g>
            ))}
            {Array.from({ length: 8 }, (_, i) => <path key={'l' + i} d={`M0,${-R * 0.36}L0,${-R * 0.78}`} transform={`rotate(${i * 45 + 22.5})`} stroke="#ffb860" strokeWidth={1.2} />)}
          </g>
          <path d="M0,-34 a17,17 0 0 1 0,34 a17,17 0 0 0 0,34 a34,34 0 0 1 0,-68z" fill="#ffd870" opacity={0.85} transform={`rotate(${f2(c.f * 1.8)})`} />
          <circle r={34} fill="none" stroke="#fff0b0" strokeWidth={1.4} />
        </g>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * TAU + c.f * 0.00, x = Math.cos(a + c.f * 0.0087) * R * 0.9, y = Math.sin(a + c.f * 0.0087) * R * 0.9 * sq, h = 150 * sstep(0.35 + i * 0.01, 0.7, c.u);
          return (
            <g key={i}>
              <defs><linearGradient id={`${c.uid}-pl${i}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffd870" stopOpacity={0.55} /><stop offset="1" stopColor="#ffd870" stopOpacity={0} /></linearGradient></defs>
              <rect x={x - 5} y={y - h} width={10} height={h} fill={`url(#${c.uid}-pl${i})`} />
            </g>
          );
        })}
      </g>
    );
  },
  front: (c) => {
    const o = env(c.u, 0.2, 0.4, 0.88, 1), sq = c.groundSquash;
    const p = c.sock.tip ?? { x: 40, y: -60 };
    return (
      <g opacity={o}>
        <g transform={`scale(1 ${f2(sq)})`}><circle r={150} fill="none" stroke="#fff0b0" strokeWidth={1.2} opacity={0.6} strokeDasharray="2 10" transform={`rotate(${f2(c.f)})`} /></g>
        {c.u > 0.3 && c.u < 0.8 && <path d={`M${f2(p.x)},${f2(p.y)}q${f2(30 * Math.sin(c.f * 0.2))},-30 ${f2(60 * Math.cos(c.f * 0.1))},-10`} stroke="#fff0b0" strokeWidth={2.4} fill="none" strokeLinecap="round" opacity={0.8} />}
        {particles(24, 8, (i, a, b, e) => { const k = ((c.f * (0.4 + e) + a * 80) % 80) / 80; const an = b * TAU; return <circle cx={Math.cos(an) * 140 * a} cy={Math.sin(an) * 140 * a * sq - k * 160} r={1 + e * 2} fill="#ffe08a" opacity={(1 - k) * 0.8} />; })}
        <Ring cx={0} cy={0} r={150 + (c.f % 20)} sq={sq} stroke="#ffd870" w={1} op={0.3} />
      </g>
    );
  },
};

const purify: AbilityDef = {
  id: 'spiritual-purification', name: 'Spiritual Purification', nameVi: 'Thanh tẩy tâm linh', loreStatus: 'proposed', weapon: 'sheathed',
  summary: 'Palms together, he chants; incense-smoke and lotus light rise, burning away every lingering curse.',
  clip: 'sig3', dur: 110,
  behind: (c) => {
    const h = c.sock.head ?? { x: 0, y: -290 }, p = c.sock.chest ?? { x: 0, y: -180 };
    const on = env(c.u, 0.2, 0.45, 0.85, 1), rays = sstep(0.4, 0.62, c.u);
    return (
      <g opacity={on}>
        <Glow id={`${c.uid}-pg`} cx={h.x} cy={h.y + 40} r={200} color="#fff2c0" op={rays * 0.55} />
        {Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU + c.f * 0.004, l = (140 + rnd(2, i) * 130) * rays; return <path key={i} d={`M${f2(p.x + Math.cos(a) * 30)},${f2(p.y + Math.sin(a) * 30)}L${f2(p.x + Math.cos(a) * l)},${f2(p.y + Math.sin(a) * l)}`} stroke="#fff2c0" strokeWidth={1.2 + (i % 3)} opacity={0.22} />; })}
        <ellipse cx={h.x} cy={h.y - 4} rx={40} ry={40} fill="none" stroke="#ffe9a0" strokeWidth={2.4} opacity={rays * 0.9} />
        <ellipse cx={h.x} cy={h.y - 4} rx={50} ry={50} fill="none" stroke="#ffe9a0" strokeWidth={0.8} opacity={rays * 0.6} strokeDasharray="3 5" />
      </g>
    );
  },
  front: (c) => {
    const on = env(c.u, 0.18, 0.4, 0.88, 1), bloom = sstep(0.25, 0.6, c.u), sq = c.groundSquash;
    const petals = [0, 1].map((ring) => Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU + ring * 0.31, R = (50 + ring * 38) * bloom, w = 26 + ring * 6;
      const x = Math.cos(a) * R, y = Math.sin(a) * R * sq * 1.5, l = (26 + ring * 8) * bloom;
      return <path key={ring + '-' + i} d={`M${f2(x)},${f2(y)} q${f2(Math.cos(a) * w * 0.3 - Math.sin(a) * 9)},${f2(-l * 0.9)} ${f2(Math.cos(a) * 6)},${f2(-l * 1.7)} q${f2(Math.cos(a) * w * 0.3 + Math.sin(a) * 9)},${f2(l * 0.9)} ${f2(-Math.cos(a) * 6)},${f2(l * 1.7)}Z`} fill={ring ? '#ffd9e6' : '#fff2f6'} stroke="#e08aa8" strokeWidth={0.8} opacity={0.85} />;
    }));
    return (
      <g opacity={on}>
        {petals}
        {[0, 1, 2].map((i) => <path key={i} d={waveD(0, 0, 0, 0, 0, 0, 1) + `M${f2(-30 + i * 30)},-10 ` + Array.from({ length: 24 }, (_, j) => `L${f2(-30 + i * 30 + Math.sin(j * 0.6 + c.f * 0.09 + i) * (6 + j * 0.9))},${f2(-10 - j * 13)}`).join('')} fill="none" stroke="#f4ede0" strokeWidth={4 - i} strokeLinecap="round" opacity={0.32 * bloom} />)}
        {particles(36, 17, (i, a, b, e) => { const k = ((c.f * (0.5 + e * 0.8) + a * 120) % 120) / 120; return <circle cx={(b - 0.5) * 240 + Math.sin(c.f * 0.05 + i) * 8} cy={-k * 380 + 10} r={0.9 + e * 2} fill={i % 3 ? '#fff2c0' : '#ffc0d4'} opacity={(1 - k) * 0.9 * bloom} />; })}
        <Ring cx={0} cy={0} r={170 * bloom} sq={sq} stroke="#fff2c0" w={2} op={0.7 * (1 - bloom * 0.6)} />
      </g>
    );
  },
};

export const abilities: Record<string, AbilityDef> = { [talis.id]: talis, [seal.id]: seal, [purify.id]: purify };
export const abilityOrder = [talis.id, seal.id, purify.id];
export const _ = clamp;
