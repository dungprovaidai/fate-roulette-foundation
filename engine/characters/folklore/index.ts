// Fate Roulette character library — public API. Import from here in Remotion compositions (no preview app needed).
export { Character, CharacterSvg, CharacterPortrait, portraitViewBox, evaluateCharacter, getCharacterState, resolveLighting } from './core/CharacterView';
export { CHARACTERS, CHARACTER_IDS, getCharacter } from './registry';
export { LIGHTING } from './core/scene';
export type { Lighting } from './core/scene';
export { EXPR_IDS } from './core/types';
export type { CharacterId, CharacterProps, CharacterDef, ExprId, AbilityDef, Sockets, Face } from './core/types';
export type { Clip, Pose, WeaponState } from './core/humanoid';
