// Integration example — render Kuchisake-onna inside any SVG/Remotion composition (frame-driven, deterministic).
import React from 'react';
import { Character, getCharacterState } from '../../index';

export const KuchisakeonnaExample: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920">
    <Character id="kuchisake-onna" frame={frame} clip="walk" x={540} y={1500} scale={3.2} view={90} expression="neutral" lighting="cinematic" />
  </svg>
);
// Sockets / contact frames for VFX & hit timing:
//   const s = getCharacterState({ id: 'kuchisake-onna', clip: 'attack1', time: 15, view: 90 });
//   s.screen.tipA  // screen-space socket,  s.contacts  // clip contact frames
//   // ability: <Character id="kuchisake-onna" ability={{ id: 'mirror-step', time: frame }} />
