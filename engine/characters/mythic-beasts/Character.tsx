// React adapter: renders any character package inside an existing <svg>. Works in Remotion or plain React.
import React from 'react';
import { characters } from './index';
import { renderCharacter } from './core/render';
import type { CharacterDef, CharacterProps } from './core/types';

export const Character: React.FC<CharacterProps & { id?: string; def?: CharacterDef }> = ({ id, def, ...props }) => {
  const d = def ?? characters[id ?? ''];
  if (!d) return null;
  return <g dangerouslySetInnerHTML={{ __html: renderCharacter(d, props) }} />;
};
export default Character;
