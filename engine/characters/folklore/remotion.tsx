// Thin Remotion adapter (kept out of the preview bundle; requires the `remotion` package of the host repo).
//   <RemotionCharacter id="ma-da" clip="run" x={540} y={1500} scale={3} view={30} />
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Character } from './core/CharacterView';
import type { CharacterProps } from './core/types';

export const RemotionCharacter: React.FC<CharacterProps> = (p) => {
  const frame = useCurrentFrame();
  return <Character {...p} frame={p.frame ?? frame} />;
};
/** Drop-in <svg> layer sized for the series default 1080×1920 canvas. */
export const CharacterLayer: React.FC<CharacterProps> = (p) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}><RemotionCharacter {...p} /></svg>
);
