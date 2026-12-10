// Minimal Remotion integration. The character is a pure function of (frame, props): no wall-clock, no randomness.
import React, { useEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { drawCharacter } from '../../../../engine/studio/character';
import './index'; // registers 'cu-chulainn'

export const CChulainnShot: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.clearRect(0, 0, width, height);
    drawCharacter(g, {
      characterId: 'cu-chulainn', frame, fps, x: width / 2, y: height * 0.82, scale: 2.4,
      view: 'threeQuarter', clip: 'run', clipStartFrame: 0, speed: 1, expression: 'angry',
      weapon: true, damage: 0, opacity: 1, light: { preset: 'cinematic' },
      ability: frame >= 30 ? { id: 'gae-bolg-strike', startFrame: 30 } : null,
    });
  });
  return <AbsoluteFill><canvas ref={ref} width={width} height={height} /></AbsoluteFill>;
};
// Sockets / ground anchors / contact frames: getSockets(props), getContactFrames('cu-chulainn', clipId, fps).
