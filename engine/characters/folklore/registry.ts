// Character package registry. Each package lives at engine/characters/<id>/<version>/ and exports `character`.
import type { CharacterDef, CharacterId } from './core/types';
import { character as kuchisake } from './kuchisake-onna/v001/index';
import { character as blind } from './blind-hunter/v001/index';
import { character as mada } from './ma-da/v001/index';
import { character as thay } from './thay-phap/v001/index';

export const CHARACTERS: Partial<Record<CharacterId, CharacterDef>> = {
  'kuchisake-onna': kuchisake,
  'blind-hunter': blind,
  'ma-da': mada,
  'thay-phap': thay,
};
export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];
export function getCharacter(id: CharacterId): CharacterDef {
  const c = CHARACTERS[id];
  if (!c) throw new Error(`Unknown character id: ${id}`);
  return c;
}
