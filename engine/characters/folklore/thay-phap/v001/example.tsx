// Integration example — render The Exorcist inside any SVG/Remotion composition (frame-driven, deterministic).
import React from 'react';
import { Character, getCharacterState } from '../../index';

export const TheExorcistExample: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920">
    <Character id="thay-phap" frame={frame} clip="walk" x={540} y={1500} scale={3.2} view={90} expression="neutral" lighting="cinematic" />
  </svg>
);
// Sockets / contact frames for VFX & hit timing:
//   const s = getCharacterState({ id: 'thay-phap', clip: 'attack1', time: 15, view: 90 });
//   s.screen.edgeMid  // screen-space socket,  s.contacts  // clip contact frames
//   // ability: <Character id="thay-phap" ability={{ id: 'protective-talismans', time: frame }} />
