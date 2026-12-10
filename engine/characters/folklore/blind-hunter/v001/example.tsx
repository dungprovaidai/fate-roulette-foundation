// Integration example — render The Blind Hunter inside any SVG/Remotion composition (frame-driven, deterministic).
import React from 'react';
import { Character, getCharacterState } from '../../index';

export const TheBlindHunterExample: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920">
    <Character id="blind-hunter" frame={frame} clip="walk" x={540} y={1500} scale={3.2} view={90} expression="neutral" lighting="cinematic" />
  </svg>
);
// Sockets / contact frames for VFX & hit timing:
//   const s = getCharacterState({ id: 'blind-hunter', clip: 'attack1', time: 15, view: 90 });
//   s.screen.edgeMid  // screen-space socket,  s.contacts  // clip contact frames
//   // ability: <Character id="blind-hunter" ability={{ id: 'echolocation', time: frame }} />
