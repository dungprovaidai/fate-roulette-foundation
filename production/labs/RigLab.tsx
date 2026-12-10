import React from 'react';
import { AbsoluteFill } from 'remotion';
import { HumanoidActor } from '../../engine/rig/Actor';
import { viewerDesign, wardenStandIn } from '../../engine/rig/HumanoidRig';
import { SerpentRig, WraithRig } from '../../engine/rig/CreatureRig';
import { W, H, useFontsReady } from '../../engine/theme';

/** Character / creature lab: one panel per clip so animators can review silhouettes at a glance. */
export const RigLab: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  useFontsReady();
  const cells: { clip: string; x: number; y: number; who: 'v' | 'w'; prop?: 'staff' | 'flashlight'; f: 1 | -1; off: number }[] = [
    { clip: 'run', x: 270, y: 560, who: 'v', prop: 'flashlight', f: 1, off: 3 },
    { clip: 'walk', x: 810, y: 560, who: 'v', f: 1, off: 7 },
    { clip: 'idleScared', x: 270, y: 1000, who: 'v', f: 1, off: 0 },
    { clip: 'stumble', x: 810, y: 1000, who: 'v', f: 1, off: 20 },
    { clip: 'strike', x: 270, y: 1440, who: 'w', prop: 'staff', f: 1, off: 20 },
    { clip: 'guard', x: 810, y: 1440, who: 'w', prop: 'staff', f: -1, off: 9 },
  ];
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(#10142a,#05060e)' }}>
      {cells.map((c, i) => (
        <HumanoidActor key={i} design={c.who === 'v' ? viewerDesign : wardenStandIn} track={[{ clip: c.clip, from: 0 }]} t={c.off + t0} x={c.x} y={c.y} scale={0.95} facing={c.f} prop={c.prop ?? 'none'} />
      ))}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <SerpentRig head={(t) => ({ x: 300 + t * 6 + 140, y: 1760 + Math.sin(t * 0.1) * 50 })} t={90} />
        <WraithRig path={(t) => ({ x: 830 + Math.sin(t * 0.02) * 10, y: 1740 })} t={40} scale={0.55} reach={0.7} />
      </svg>
    </AbsoluteFill>
  );
};
