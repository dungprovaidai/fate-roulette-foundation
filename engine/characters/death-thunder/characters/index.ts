// Character registry — every package is independently importable; this file only aggregates them for the preview.
import type { CharacterModule } from '../runtime/types';
import { grimReaper } from './grim-reaper/index';
import { nineLivedBlackCat } from './nine-lived-black-cat/index';
import { jormungandr } from './jormungandr/index';
import { thor } from './thor/index';

export const CHARACTERS: CharacterModule[] = [grimReaper, nineLivedBlackCat, jormungandr, thor];
export const getCharacter = (id: string) => CHARACTERS.find((c) => c.id === id);
export { grimReaper, nineLivedBlackCat, jormungandr, thor };
