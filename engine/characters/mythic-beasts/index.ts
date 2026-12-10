// Character library entry point. Import a single package (e.g. './wendigo/v001') or the whole catalogue.
import { wendigo } from './wendigo/v001/index';
import { werewolf } from './werewolf/v001/index';
import { medusa } from './medusa/v001/index';
import { sunWukong } from './sun-wukong/v001/index';
import type { CharacterDef } from './core/types';

export const characters: Record<string, CharacterDef> = { wendigo, werewolf, medusa, 'sun-wukong': sunWukong };
export const characterIds = Object.keys(characters);
export * from './core/types';
export { renderCharacter, renderPortraitSvg, renderDesignSheetSvg, characterState, evaluate, resolveAz } from './core/render';
export { LIGHTS } from './core/scene';
export { wendigo, werewolf, medusa, sunWukong };
