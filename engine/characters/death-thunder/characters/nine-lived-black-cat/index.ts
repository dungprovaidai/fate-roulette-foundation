import type { CharacterModule } from '../../runtime/types';
import { CAT_CLIPS } from './clips';
import { CAT_ABILITIES, CAT_EXPR, renderCat } from './figure';

export const nineLivedBlackCat: CharacterModule = {
  id: 'nine-lived-black-cat',
  name: 'Nine-Lived Black Cat',
  title: 'Spectral guardian with nine lives',
  role: 'protector',
  version: 'v001',
  heightCm: 28,
  fitScale: 15,
  clips: CAT_CLIPS,
  defaultClip: 'idle',
  expressions: Object.keys(CAT_EXPR),
  abilities: CAT_ABILITIES,
  weaponLabel: 'Claws + life halo',
  weaponStates: { drawn: 'Claws out, nine lives shown', stowed: 'Claws sheathed, lives shown', absent: 'Plain cat, no lives' },
  portrait: { view: 28, clip: 'idle', frame: 6, expression: 'neutral', cx: 22, cy: -32, size: 44, lighting: 'cinematic' },
  focus: { cx: 4, cy: -26 },
  abilitySpan: 150,
  render: renderCat,
};
