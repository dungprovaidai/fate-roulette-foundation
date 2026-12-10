// Toy General signature VFX + the ToySoldier swarm agent. Uses the reusable swarm-command system (engine/vfx/swarm).
import React from 'react';
import { TAU, clamp, ease, hash } from '../../../../core/math';
import { AgentState, SwarmLayer, SwarmSpec } from '../../vfx/swarm';
import type { DrawResult, DrawState, FxResult } from '../factory';
import type { HPose } from '../../rig/humanoid';
import { PAL } from './art';

const cogPath = (r: number, teeth = 10) => {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * TAU, rr = i % 2 ? r * 0.82 : r; pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`); }
  return 'M' + pts.join(' L') + ' Z';
};

/** One tin soldier (feet at y = 0, faces +x). Pure function of its AgentState. */
export const ToySoldier: React.FC<{ a: AgentState }> = ({ a }) => {
  const walk = a.mode === 'march' || a.mode === 'charge' ? Math.sin(a.phase) : 0;
  const shield = a.mode === 'shield';
  const sw = a.mode === 'charge' ? 14 : 9;
  const bob = Math.abs(walk) * 2.5;
  return (
    <g transform={`translate(0 ${-bob})`}>
      {[-1, 1].map((sd) => (
        <g key={sd} transform={`translate(${sd * 7} -52) rotate(${walk * sd * sw})`}>
          <rect x={-5} y={0} width={10} height={40} rx={4} fill={PAL.navy} stroke="#0a1030" strokeWidth={1.6} />
          <path d="M-6,32 h12 v14 h-6 q-8,0 -10,-3 z" fill={PAL.boot} stroke="#050305" strokeWidth={1.4} />
        </g>
      ))}
      <rect x={-17} y={-104} width={34} height={56} rx={9} fill={PAL.coat} stroke="#3d0a14" strokeWidth={2} />
      <rect x={-17} y={-104} width={11} height={56} rx={6} fill="#6e1424" opacity={0.55} />
      <path d="M-17,-96 L17,-62 M17,-96 L-17,-62" stroke={PAL.white} strokeWidth={4} opacity={0.9} />
      <rect x={-17} y={-62} width={34} height={6} fill="#2a1a16" /><rect x={-4} y={-63} width={8} height={8} fill={PAL.brass} />
      <circle cx={0} cy={-120} r={17} fill={PAL.ivory} stroke="#5a3426" strokeWidth={2} />
      <circle cx={7} cy={-121} r={2.4} fill="#16213a" /><circle cx={-3} cy={-121} r={2.4} fill="#16213a" />
      <circle cx={0} cy={-114} r={2.6} fill="#e8a48f" /><path d="M-6,-110 q6,3 12,0" stroke="#6a2024" strokeWidth={1.6} fill="none" />
      <rect x={-17} y={-152} width={34} height={30} rx={5} fill="#14183a" stroke="#05061a" strokeWidth={2} />
      <rect x={-18} y={-128} width={36} height={6} fill={PAL.brass} stroke="#4a2d10" strokeWidth={1.2} />
      <path d={`M0,-152 q${6 + walk * 3},-16 ${10 + walk * 4},-18`} stroke={PAL.plume} strokeWidth={7} strokeLinecap="round" fill="none" />
      {shield ? (
        <g transform="translate(20 -78)">
          <path d="M0,-34 L22,-26 L22,10 Q22,28 0,38 Q-22,28 -22,10 L-22,-26 Z" fill={PAL.brass} stroke="#4a2d10" strokeWidth={2.4} />
          <path d="M0,-34 L22,-26 L22,10 Q22,28 0,38 Z" fill="#a8741f" opacity={0.6} />
          <path d={cogPath(10, 8)} fill={PAL.navy} stroke="#0a1030" strokeWidth={1.6} />
          <rect x={-3} y={-30} width={6} height={64} fill="#fff0a8" opacity={0.35} />
        </g>
      ) : (
        <g transform={`translate(10 -88) rotate(${walk * 14 - 12})`}>
          <rect x={-4} y={0} width={9} height={36} rx={4} fill={PAL.coat} stroke="#3d0a14" strokeWidth={1.6} />
          <rect x={14} y={-54} width={4} height={92} fill="#5a3a22" stroke="#25140a" strokeWidth={1.2} />
          <path d="M16,-54 l-7,-16 l7,-18 l7,18 z" fill={PAL.steel} stroke="#1f2a3a" strokeWidth={1.6} />
        </g>
      )}
    </g>
  );
};

const CogSigil: React.FC<{ x: number; y: number; t: number; r: number; a: number }> = ({ x, y, t, r, a }) => (
  <g opacity={a} transform={`translate(${x} ${y}) scale(1 0.28)`}>
    <circle r={r} fill="#ffcf5a" opacity={0.14} />
    <circle r={r} fill="none" stroke={PAL.brass} strokeWidth={6} />
    <circle r={r * 0.8} fill="none" stroke="#fff0a8" strokeWidth={2.5} strokeDasharray="10 8" strokeDashoffset={t * 2} />
    <g transform={`rotate(${t * 2})`}><path d={cogPath(r * 0.62, 12)} fill="none" stroke={PAL.brass} strokeWidth={5} /></g>
    <g transform={`rotate(${-t * 3.2})`}><path d={cogPath(r * 0.34, 8)} fill="#ffcf5a" opacity={0.5} stroke="#fff0a8" strokeWidth={3} /></g>
  </g>
);

const sparks = (x: number, y: number, t: number, n: number, seed: number, power = 1) =>
  Array.from({ length: n }, (_, i) => {
    if (t < 0) return null;
    const a = -Math.PI / 2 + (hash(seed + i) - 0.5) * 2.6, sp = (3 + hash(seed + i + 40) * 7) * power, life = clamp(1 - t / (18 + hash(seed + i + 9) * 16));
    if (life <= 0) return null;
    return <rect key={i} x={x + Math.cos(a) * sp * t * 0.7} y={y + Math.sin(a) * sp * t * 0.7 + 0.2 * t * t * 0.5} width={4 * life + 1} height={2} fill={i % 2 ? '#fff0a8' : '#ffb347'} opacity={life} transform={`rotate(${(a * 180) / Math.PI} ${x + Math.cos(a) * sp * t * 0.7} ${y + Math.sin(a) * sp * t * 0.7})`} />;
  });

export function fx(s: DrawState<HPose>, drawn: DrawResult): FxResult {
  const a = s.ability;
  if (!a) return {};
  const t = a.t, I = a.intensity, contact = a.def.contact, count = a.def.params.soldiers ?? 12;
  const fade = 1 - clamp((t - a.def.frames) / 18);
  const tip = drawn.sockets.find((k) => k.id === 'weapon-tip') ?? { x: 120, y: -150 };
  const back: React.ReactNode[] = [], front: React.ReactNode[] = [];
  const base: Omit<SwarmSpec, 'commands'> = { count, seed: 7, origin: { x: 150, y: 8 }, formation: 'phalanx', spacing: 46, facing: 1 };

  if (a.def.id === 'toy-legion') {
    const spec: SwarmSpec = { ...base, commands: [{ at: contact, dur: 16, type: 'summon', formation: 'phalanx', to: { x: 190, y: 14 }, stagger: 2.2 }, { at: contact + 46, dur: 18, type: 'march', formation: 'column', to: { x: 300, y: 14 }, stagger: 1 }] };
    back.push(<CogSigil key="sg" x={190} y={14} t={t} r={150 * I} a={clamp((t - 6) / 10) * fade * clamp(1 - (t - 60) / 20)} />);
    front.push(<g key="sw" opacity={fade}><SwarmLayer spec={spec} frame={t} renderAgent={(ag) => <ToySoldier a={ag} />} /></g>);
    front.push(<g key="sp">{sparks(190, 10, t - contact, 22, 3, 1.1)}</g>);
  }
  if (a.def.id === 'shield-formation') {
    const spec: SwarmSpec = { ...base, origin: { x: 90, y: 14 }, formation: 'column', commands: [
      { at: 0, dur: 4, type: 'summon', formation: 'column', to: { x: 120, y: 14 }, stagger: 0.8 },
      { at: 14, dur: 18, type: 'form', formation: 'wedge', to: { x: 210, y: 14 }, stagger: 1 },
      { at: contact, dur: 16, type: 'shield', formation: 'arc', to: { x: 200, y: 8 }, stagger: 0.8 },
    ] };
    const k = clamp((t - contact) / 10);
    front.push(<g key="sw" opacity={fade}><SwarmLayer spec={spec} frame={t} renderAgent={(ag) => <ToySoldier a={ag} />} /></g>);
    front.push(<ellipse key="barrier" cx={215} cy={-80} rx={90 * ease.outBack(k)} ry={150 * ease.outBack(k)} fill="#ffe08a" opacity={0.14 * fade * (1 - clamp((t - contact - 30) / 30) * 0.7)} stroke="#fff0a8" strokeWidth={3} strokeOpacity={0.5} />);
    front.push(<g key="fl">{sparks(210, -40, t - contact - 8, 20, 9, 1.3)}</g>);
  }
  if (a.def.id === 'mechanical-charge') {
    const dist = (a.def.params.distance ?? 520) * I;
    const spec: SwarmSpec = { ...base, origin: { x: -40, y: 14 }, formation: 'wedge', commands: [{ at: 0, dur: 3, type: 'summon', formation: 'wedge', to: { x: 10, y: 14 }, stagger: 0.4 }, { at: contact - 8, dur: 26, type: 'charge', formation: 'wedge', to: { x: dist, y: 14 }, stagger: 0.9 }] };
    back.push(<g key="sw" opacity={fade}><SwarmLayer spec={spec} frame={t} renderAgent={(ag) => <ToySoldier a={ag} />} /></g>);
    // speed streaks + dust + gear sparks around the general
    const go = clamp((t - contact + 6) / 6) * fade;
    for (let i = 0; i < 9; i++) front.push(<line key={`l${i}`} x1={-20 - hash(i) * 30} y1={-40 - i * 24} x2={-90 - hash(i + 5) * 90} y2={-40 - i * 24} stroke="#fff0a8" strokeWidth={2} opacity={0.5 * go} />);
    front.push(<g key="sp">{sparks(-20, 0, (t - contact) % 14, 14, 21, 0.9)}</g>);
    front.push(<g key="ring" opacity={go * 0.8}><ellipse cx={tip.x} cy={tip.y} rx={26} ry={9} fill="none" stroke="#ffe08a" strokeWidth={3} /></g>);
  }
  return { back, front };
}
