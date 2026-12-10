// Boogeyman VFX: Shadow Step, Hungry Sack capture, Nightmare manifestation (reusable swarm of shadow figments).
import React from 'react';
import { TAU, clamp, ease, hash } from '../../../../core/math';
import { Pt, ribbon } from '../../rig/paint';
import { InkCloud, ShadowTendril, ShadowWisps } from '../../vfx/ink';
import { AgentState, SwarmLayer, SwarmSpec } from '../../vfx/swarm';
import type { DrawResult, DrawState, FxResult } from '../factory';
import type { HPose } from '../../rig/humanoid';
import { PAL } from './art';

/** swarm agent: a clawing shadow hand with an unblinking eye */
export const Figment: React.FC<{ a: AgentState }> = ({ a }) => {
  const w = Math.sin(a.phase * 0.6);
  return (
    <g>
      <ellipse cx={0} cy={2} rx={26} ry={5} fill="#000" opacity={0.5} />
      {[-2, -1, 0, 1, 2].map((i) => <path key={i} d={ribbon([{ x: i * 5, y: 0 }, { x: i * 8 + w * 4, y: -30 }, { x: i * 13 + w * 7, y: -56 - (2 - Math.abs(i)) * 6 }], [5, 3.6, 1], { tip: true })} fill="#0b0614" stroke="#5a3f93" strokeWidth={1.2} />)}
      <ellipse cx={0} cy={-18} rx={13} ry={11} fill="#0b0614" stroke="#5a3f93" strokeWidth={1.4} />
      <ellipse cx={0} cy={-18} rx={8} ry={Math.max(1, 6 * (0.5 + 0.5 * Math.cos(a.phase * 0.2)))} fill={PAL.eye} />
      <circle cx={0} cy={-18} r={2.6} fill="#120a1c" />
    </g>
  );
};

export function fx(s: DrawState<HPose>, drawn: DrawResult): FxResult {
  const a = s.ability;
  if (!a) return {};
  const { c } = s;
  const t = a.t, I = a.intensity, contact = a.def.contact;
  const fade = 1 - clamp((t - a.def.frames) / 18);
  const sock = (id: string) => drawn.sockets.find((k) => k.id === id);
  const back: React.ReactNode[] = [], front: React.ReactNode[] = [];

  if (a.def.id === 'shadow-step') {
    const dist = (a.def.params.distance ?? 300) * I;
    const vanish = 20, emerge = 50;
    const k1 = clamp((t - vanish) / 18);
    // shadow smear sliding along the ground
    if (t > vanish - 4 && t < emerge + 6) {
      const x0 = 0, x1 = dist * ease.inOutCubic(k1);
      const pts: Pt[] = Array.from({ length: 12 }, (_, i) => ({ x: x0 + (x1 - x0) * (i / 11), y: -2 - Math.sin(i * 0.7 + t * 0.3) * 6 }));
      back.push(<g key="sm" opacity={clamp(1 - Math.abs(t - 36) / 22)}>
        <path d={ribbon(pts, pts.map((_, i) => 6 + 26 * Math.sin((i / 11) * Math.PI)))} fill="#05030a" opacity={0.92} />
        {[PAL.violet].map((col) => <path key={col} d={'M' + pts.map((p) => `${p.x.toFixed(1)},${(p.y - 4).toFixed(1)}`).join(' L')} stroke={col} strokeWidth={2} fill="none" opacity={0.7} strokeDasharray="10 12" strokeDashoffset={-t * 3} />)}
      </g>);
    }
    front.push(<InkCloud key="o" c={c} x={0} y={-120} t={t - vanish + 6} r={90} seed={5} color="#07040f" edge={PAL.violet} n={14} life={50} rise={1.2} />);
    front.push(<InkCloud key="e" c={c} x={dist} y={-140} t={t - emerge + 4} r={100} seed={9} color="#07040f" edge={PAL.violet} n={16} life={56} rise={1.4} />);
    front.push(<ShadowWisps key="w1" x={0} y={0} t={t} w={110} h={320} seed={2} n={10} alpha={clamp((t - 10) / 8) * clamp(1 - (t - 34) / 10)} />);
    front.push(<ShadowWisps key="w2" x={dist} y={0} t={t} w={110} h={340} seed={6} n={12} alpha={clamp((t - 44) / 6) * clamp(1 - (t - 62) / 14)} />);
    // emerging eyes in the darkness while unseen
    const ey = clamp((t - 24) / 8) * clamp(1 - (t - 46) / 8);
    front.push(<g key="eyes" opacity={ey}>{[-1, 1].map((sd) => <ellipse key={sd} cx={dist * ease.inOutCubic(k1) + sd * 14} cy={-40} rx={9} ry={3} fill={PAL.eye} />)}</g>);
  }

  if (a.def.id === 'sack-capture') {
    const mouth = sock('sack-mouth') ?? { x: 200, y: -240 };
    const range = (a.def.params.range ?? 380) * I;
    const tgt = a.target ?? { x: mouth.x + range, y: mouth.y + 40 };
    const open = ease.outCubic(clamp((t - 22) / 14)) * fade;
    for (let i = 0; i < 6; i++) {
      const lag = i * 3;
      const k = ease.outQuint(clamp((t - contact + 4 - lag) / 16));
      const ret = ease.inOutCubic(clamp((t - contact - 16 - lag) / 24));
      const reach = k * (1 - ret);
      const to = { x: mouth.x + (tgt.x - mouth.x) * reach + Math.sin(i * 2) * 20 * reach, y: mouth.y + (tgt.y - mouth.y) * reach + (i - 2.5) * 26 * reach };
      if (reach > 0.02) front.push(<g key={`t${i}`} opacity={fade}><ShadowTendril from={{ x: mouth.x, y: mouth.y }} to={to} t={t + i * 7} w={11} seed={i + 1} sway={1.4} /></g>);
    }
    // violet suction streaks drawn into the mouth
    for (let i = 0; i < 18; i++) {
      const ph = (t * 0.045 + hash(i)) % 1, ang = hash(i + 50) * TAU, rr = (1 - ph) * (200 + hash(i + 9) * 120);
      front.push(<circle key={`p${i}`} cx={mouth.x + Math.cos(ang) * rr * 1.2} cy={mouth.y + Math.sin(ang) * rr * 0.7} r={2 + 4 * ph} fill={PAL.violet} opacity={open * (0.2 + 0.7 * ph)} />);
    }
    back.push(<ellipse key="gl" cx={mouth.x} cy={mouth.y} rx={90 * open} ry={110 * open} fill={PAL.violet} opacity={0.2 * open} />);
    front.push(<ShadowWisps key="sw" x={mouth.x} y={mouth.y + 40} t={t} w={80} h={140} seed={4} n={8} alpha={open} />);
  }

  if (a.def.id === 'nightmare-bloom') {
    const n = a.def.params.figments ?? 14;
    const spec: SwarmSpec = { count: n, seed: 11, origin: { x: 0, y: 14 }, formation: 'circle', spacing: 52, facing: 1, commands: [
      { at: contact, dur: 14, type: 'summon', formation: 'circle', to: { x: 120, y: 30 }, stagger: 1.4 },
      { at: contact + 34, dur: 24, type: 'disperse', formation: 'scatter', to: { x: 200, y: 30 }, stagger: 1 },
      { at: contact + 54, dur: 10, type: 'dismiss', stagger: 0.6 },
    ] };
    const pool = ease.outCubic(clamp((t - 18) / 22));
    back.push(<ellipse key="pool" cx={90} cy={12} rx={380 * pool * I} ry={64 * pool * I} fill="#05030a" opacity={0.85 * fade} />);
    back.push(<ellipse key="pool2" cx={90} cy={12} rx={380 * pool * I} ry={64 * pool * I} fill="none" stroke={PAL.violet} strokeWidth={2.5} opacity={0.5 * fade} strokeDasharray="14 10" strokeDashoffset={-t * 2} />);
    back.push(<g key="sw" opacity={fade}><SwarmLayer spec={spec} frame={t} renderAgent={(ag) => <Figment a={ag} />} /></g>);
    // floating eyes opening in the air
    for (let i = 0; i < 9; i++) {
      const o = clamp((t - contact - i * 3) / 8) * clamp(1 - (t - 76 - i) / 10);
      const ex = -160 + i * 90 + Math.sin(i * 3) * 30, ey = -380 + (i % 3) * 90 + Math.sin(t * 0.06 + i) * 10;
      front.push(<g key={`e${i}`} opacity={o * 0.9}><ellipse cx={ex} cy={ey} rx={22} ry={Math.max(1, 9 * o)} fill="#0a050f" stroke={PAL.violet} strokeWidth={2} /><circle cx={ex + Math.sin(t * 0.1 + i) * 5} cy={ey} r={Math.max(1, 5 * o)} fill={PAL.eye} /></g>);
    }
    front.push(<InkCloud key="ink" c={c} x={90} y={-60} t={t - 30} r={220} seed={3} color="#07040f" edge={PAL.violet} n={18} life={70} rise={0.6} opacity={0.7} />);
  }
  return { back, front };
}
