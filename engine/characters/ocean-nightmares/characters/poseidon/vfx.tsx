// Poseidon signature VFX: Tide Command (water manipulation), Tidal Barrier, Leviathan Lance. Reusable via the water library.
import React from 'react';
import { TAU, clamp, ease } from '../../../../core/math';
import { Pt } from '../../rig/paint';
import { DEEPWATER, ShockRing, Splash, TidalBarrier, WATER, WaterStream, Whirlpool } from '../../vfx/water';
import { WaterSpear } from '../../vfx/water';
import type { DrawResult, DrawState, FxResult } from '../factory';
import type { HPose } from '../../rig/humanoid';

export function fx(s: DrawState<HPose>, drawn: DrawResult): FxResult {
  const a = s.ability;
  if (!a) return {};
  const { c } = s;
  const sock = (id: string) => drawn.sockets.find((k) => k.id === id);
  const t = a.t, I = a.intensity;
  const fade = 1 - clamp((t - a.def.frames) / 18);
  const back: React.ReactNode[] = [], front: React.ReactNode[] = [];

  if (a.def.id === 'tide-command') {
    const hl = sock('hand-l') ?? { x: -60, y: -200 }, hr = sock('hand-r') ?? { x: 60, y: -200 };
    const target = a.target ?? { x: 500, y: -230 };
    const N = 5, contact = a.def.contact;
    for (let k = 0; k < N; k++) {
      const appear = ease.outCubic(clamp((t - 6 - k * 2) / 14));
      if (appear <= 0) continue;
      const launch = clamp((t - (contact + k * 4)) / 18);
      const base = t * 0.13 + (k * TAU) / N;
      const rad = 150 + (k % 2) * 36, cy = -250 + (k - 2) * 34 + Math.sin(t * 0.09 + k) * 14;
      const pts: Pt[] = [];
      for (let j = 0; j < 20; j++) {
        const ang = base - j * 0.075;
        const orbit = { x: Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad * 0.26 };
        const src = k % 2 ? hl : hr;
        const arm = ease.outCubic(clamp(appear * 1.3 - j / 24));
        const gathered = { x: src.x + (orbit.x - src.x) * arm, y: src.y + (orbit.y - src.y) * arm };
        const e = ease.inOutCubic(launch);
        const lineP = { x: src.x + (target.x - src.x) * clamp((j / 19) * 0.55 + launch * 0.75), y: src.y + (target.y - src.y) * clamp((j / 19) * 0.55 + launch * 0.75) - Math.sin((j / 19) * Math.PI) * 40 * (1 - launch) };
        pts.push({ x: gathered.x + (lineP.x - gathered.x) * e, y: gathered.y + (lineP.y - gathered.y) * e });
      }
      const w0 = 3, w1 = (10 + (k % 3) * 2) * I;
      const node = <WaterStream key={k} c={c} pts={pts} w0={w0} w1={w1} t={t} seed={k + 3} flow={1.6} opacity={fade * appear} drops={8} />;
      const meanSin = Math.sin(base - 0.7);
      (launch > 0.3 || meanSin > 0 ? front : back).push(node);
    }
    if (t > contact) front.push(<Splash key="sp" c={c} x={target.x} y={target.y + 60} t={t - contact - 14} power={1.1} seed={4} />);
    front.push(<ShockRing key="r" x={hr.x} y={hr.y} t={t - contact} r={90} flat={1} />);
  }

  if (a.def.id === 'tidal-barrier') {
    const rise = clamp((t - 26) / 20);
    const gx = 230;
    back.push(<TidalBarrier key="b" c={c} x={gx + 26} y={6} w={380 * I} h={400 * I} t={t} rise={rise - 0.08} pal={DEEPWATER} seed={2} />);
    front.push(<g key="f" opacity={fade}><TidalBarrier c={c} x={gx} y={10} w={350 * I} h={380 * I} t={t + 8} rise={rise} pal={WATER} seed={8} /></g>);
    front.push(<Splash key="sp" c={c} x={gx - 10} y={8} t={t - 26} power={1.6} seed={11} n={34} />);
    front.push(<ShockRing key="r1" x={gx - 80} y={4} t={t - 26} r={300} flat={0.18} life={26} />);
    front.push(<ShockRing key="r2" x={gx - 80} y={4} t={t - 31} r={220} flat={0.18} color="#8fe9f2" life={26} />);
    if (t < 30) {
      const tip = sock('weapon-tip');
      if (tip) front.push(<WaterStream key="g" c={c} pts={Array.from({ length: 10 }, (_, j) => ({ x: tip.x - j * 6, y: tip.y + j * 14 }))} w0={2} w1={14 * ease.inCubic(t / 30)} t={t} opacity={0.9} />);
    }
  }

  if (a.def.id === 'leviathan-lance') {
    const tip = sock('weapon-tip') ?? { x: 200, y: -300 };
    const contact = a.def.contact;
    const range = 640 * I;
    if (t < contact) {
      const k = ease.inCubic(clamp(t / contact));
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * TAU + t * 0.2, rr = 150 * (1 - k) + 10;
        const pts: Pt[] = Array.from({ length: 8 }, (_, j) => ({ x: tip.x + Math.cos(ang + j * 0.1) * rr * (1 + j * 0.06), y: tip.y + Math.sin(ang + j * 0.1) * rr * 0.6 * (1 + j * 0.06) }));
        front.push(<WaterStream key={i} c={c} pts={pts} w0={2} w1={7} t={t} seed={i} opacity={0.35 + 0.6 * k} drops={2} />);
      }
    } else {
      const prog = clamp((t - contact) / 15);
      const end = a.target ?? { x: tip.x + range, y: tip.y + 24 };
      const o = 1 - clamp((t - contact - 17) / 10);
      if (o > 0) front.push(<g key="sp" opacity={o}><WaterSpear c={c} from={{ x: tip.x, y: tip.y }} to={end} progress={prog} t={t} width={26 * I} /></g>);
      front.push(<ShockRing key="r0" x={tip.x} y={tip.y} t={t - contact} r={120} flat={1} life={16} />);
      if (prog >= 1) {
        front.push(<Splash key="imp" c={c} x={end.x} y={end.y} t={t - contact - 15} power={1.5} seed={7} n={34} />);
        front.push(<ShockRing key="r1" x={end.x} y={end.y} t={t - contact - 15} r={190} flat={0.9} life={22} />);
      }
      back.push(<g key="wp" opacity={0.7 * fade}><Whirlpool c={c} cx={tip.x + 120} cy={8} rx={170} ry={26} t={t} arms={4} growth={clamp((t - contact) / 14)} half="back" /></g>);
    }
  }
  return { back, front };
}
