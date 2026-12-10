// Integration example — render Ma Da inside any SVG/Remotion composition (frame-driven, deterministic).
import React from 'react';
import { Character, getCharacterState } from '../../index';

export const MaDaExample: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920">
    <Character id="ma-da" frame={frame} clip="walk" x={540} y={1500} scale={3.2} view={90} expression="neutral" lighting="cinematic" />
  </svg>
);
// Sockets / contact frames for VFX & hit timing:
//   const s = getCharacterState({ id: 'ma-da', clip: 'attack1', time: 15, view: 90 });
//   s.screen.tip  // screen-space socket,  s.contacts  // clip contact frames
//   // ability: <Character id="ma-da" ability={{ id: 'underwater-emergence', time: frame }} />
