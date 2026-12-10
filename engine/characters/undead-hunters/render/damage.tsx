import React, { type ReactNode } from 'react';
import { f2, h2 } from '../core/math';
import type { DrawCtx } from '../core/types';
import { surf } from './body';

/** Seeded tears, scratches and blood spots on torso for damage state 0..1 (deterministic per character). */
export function damageMarks(c: DrawCtx, blood = '#8c0f22', tear = '#0a0610'): ReactNode {
  if (c.damage < 0.05) return null;
  const n = Math.ceil(c.damage * 7);
  const seed = c.def.id.length * 13 + c.def.id.charCodeAt(0);
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = 0.12 + h2(seed, i) * 0.75;
    const lon = (h2(seed + 1, i) - 0.5) * 1.5;
    const a = surf(c.rig, t, lon, 1.12), b = surf(c.rig, t - 0.1 - h2(seed + 2, i) * 0.12, lon + 0.15 + h2(seed + 3, i) * 0.2, 1.12);
    if (!a.vis || !b.vis) continue;
    out.push(
      <g key={i}>
        <path d={`M${f2(a.x)} ${f2(a.y)}L${f2(b.x)} ${f2(b.y)}`} stroke={tear} strokeWidth="1.6" strokeLinecap="round" />
        <path d={`M${f2(a.x)} ${f2(a.y)}L${f2(b.x)} ${f2(b.y)}`} stroke={blood} strokeWidth="0.7" strokeLinecap="round" opacity="0.9" />
        <circle cx={f2(b.x)} cy={f2(b.y + 1.5)} r={f2(0.7 + h2(seed + 4, i))} fill={blood} />
      </g>,
    );
  }
  return <g opacity={Math.min(1, c.damage * 1.6)}>{out}</g>;
}
