import type { CharacterModule } from '../../runtime/types';
import { THOR_ABILITIES, THOR_CLIPS, THOR_EXPR, renderThor } from './figure';

export const thor: CharacterModule = {
  id: 'thor',
  name: 'Thor',
  title: 'Weathered thunder-god of the north',
  role: 'protector',
  version: 'v001',
  heightCm: 245,
  fitScale: 3.2,
  clips: THOR_CLIPS,
  defaultClip: 'idle',
  expressions: Object.keys(THOR_EXPR),
  abilities: THOR_ABILITIES,
  weaponLabel: 'Stormward war-hammer',
  weaponStates: { drawn: 'Hammer in hand', stowed: 'Hammer slung on back', absent: 'Unarmed' },
  portrait: { view: 30, clip: 'idle', frame: 12, expression: 'confident', cx: 6, cy: -208, size: 190, lighting: 'cinematic' },
  focus: { cx: 20, cy: -125 },
  abilitySpan: 560,
  render: renderThor,
};
