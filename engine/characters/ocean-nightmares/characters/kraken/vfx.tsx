// Kraken VFX: Tentacle Assault shockwaves, Maelstrom whirlpool, Abyssal ink cloud. Built on the shared water + ink libs.
import React from 'react';
import { clamp, ease, hash } from '../../../../core/math';
import { InkCloud } from '../../vfx/ink';
import { DEEPWATER, ShockRing, Splash, Whirlpool } from '../../vfx/water';
import type { DrawResult, DrawState, FxResult } from '../factory';
import type { KPose } from './rig';

export function fx(s: DrawState<KPose>, drawn: DrawResult): FxResult {
  const a = s.ability;
  if (!a) return {};
  const { c } = s;
  const t = a.t, I = a.intensity, contact = a.def.contact;
  const fade = 1 - clamp((t - a.def.frames) / 18);
  const sock = (id: string) => drawn.sockets.find((k) => k.id === id);
  const back: React.ReactNode[] = [], front: React.ReactNode[] = [];

  if (a.def.id === 'tentacle-assault') {
    const order = [1, 2, 0, 3, 7, 4, 6, 5];
    order.forEach((i, o) => {
      const tip = sock(`tip-${i}`); if (!tip) return;
      const hit = contact + o * 6 + 7 - 12 + 12; // strike lands 7 frames after wind-up completes
      const tt = t - (24 + o * 6 + 7);
      void hit;
      if (tt < 0 || tt > 40) return;
      front.push(<g key={`s${i}`} opacity={fade}><Splash c={c} x={tip.x} y={0} t={tt} power={2.2 * I} seed={i + 3} n={30} />
        <ShockRing x={tip.x} y={2} t={tt} r={260 * I} flat={0.2} w={7} life={26} /><ShockRing x={tip.x} y={2} t={tt - 4} r={170 * I} flat={0.2} w={5} life={22} color="#8fe9f2" /></g>);
    });
  }
  if (a.def.id === 'maelstrom') {
    const g = clamp((t - 22) / 40), rel = 1 - clamp((t - 96) / 24);
    back.push(<g key="wb" opacity={rel}><Whirlpool c={c} cx={0} cy={8} rx={720 * I} ry={120 * I} t={t} arms={6} growth={g} pal={DEEPWATER} half="back" seed={5} /></g>);
    front.push(<g key="wf" opacity={rel}><Whirlpool c={c} cx={0} cy={8} rx={720 * I} ry={120 * I} t={t} arms={6} growth={g} pal={DEEPWATER} half="front" seed={5} /></g>);
    for (let i = 0; i < 10; i++) { // water spun up into the air
      const ph = (t * 0.02 + hash(i)) % 1, ang = t * 0.12 + i * 0.63, R = 520 * g * I;
      front.push(<ellipse key={`d${i}`} cx={Math.cos(ang) * R} cy={Math.sin(ang) * R * 0.17 - 40 - ph * 260 * g} rx={7 + hash(i + 4) * 8} ry={9 + hash(i + 8) * 9} fill="#bff3f4" opacity={0.7 * rel * (1 - ph)} />);
    }
  }
  if (a.def.id === 'ink-cloud') {
    const fun = sock('funnel') ?? { x: 100, y: -250 };
    const k = t - contact;
    const jet = clamp(1 - k / 22);
    if (k > -4) {
      back.push(<InkCloud key="i1" c={c} x={fun.x - 260} y={-260} t={k} r={430 * I} seed={7} color="#0d0818" edge="#34205a" n={26} life={150} rise={0.5} />);
      front.push(<InkCloud key="i2" c={c} x={fun.x - 380} y={-220} t={k - 6} r={330 * I} seed={12} color="#0d0818" edge="#34205a" n={20} life={140} rise={0.4} opacity={0.95} />);
      for (let i = 0; i < 10; i++) front.push(<line key={`j${i}`} x1={fun.x - 20} y1={fun.y + (i - 5) * 16} x2={fun.x - 140 - hash(i) * 200} y2={fun.y + (i - 5) * 24} stroke="#7a52c0" strokeWidth={3} opacity={0.6 * jet} />);
      for (let i = 0; i < 14; i++) { const ph = (k * 0.02 + hash(i + 9)) % 1; front.push(<circle key={`g${i}`} cx={fun.x - 200 - hash(i + 2) * 420 * ease.outCubic(clamp(k / 30))} cy={-340 + hash(i + 3) * 260 - ph * 40} r={3 + hash(i) * 5} fill="#5ff2e0" opacity={0.6 * (1 - ph) * fade * clamp(k / 10)} />); }
    }
  }
  return { back, front };
}
