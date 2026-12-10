// Batch 04 character packages. Each is independently importable:  import { poseidon } from '.../characters/poseidon'
import type { CharacterPackage } from './types';
import { poseidon } from './poseidon/index';
import { toyGeneral } from './toy-general/index';
import { boogeyman } from './boogeyman/index';
import { kraken } from './kraken/index';

export { kraken, poseidon, boogeyman, toyGeneral };
export const BATCH_04: CharacterPackage[] = [kraken, poseidon, boogeyman, toyGeneral];
export const getCharacter = (id: string) => BATCH_04.find((c) => c.id === id);
export * from './types';
