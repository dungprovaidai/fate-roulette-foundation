import { registerCharacter } from '../character/runtime';
import type { CharacterDef } from '../core/types';
import { draculaDef } from '../characters/dracula/v001/index';
import { jiangshiDef } from '../characters/ancient-jiangshi/v001/index';
import { nezhaDef } from '../characters/nezha/v001/index';
import { vanHelsingDef } from '../characters/van-helsing/v001/index';

/**
 * Character registry (code side). Records for Batch 06 only; earlier batches register themselves through the same
 * `registerCharacter()` call and are never touched here. Data-side records live in data/characters/*.json.
 */
export const BATCH_06: CharacterDef[] = [draculaDef, vanHelsingDef, jiangshiDef, nezhaDef];
BATCH_06.forEach(registerCharacter);

export { registerCharacter, getCharacterDef, listCharacterDefs } from '../character/runtime';
