import type { CharacterModule } from '../../runtime/types';
import { SERPENT_ABILITIES, SERPENT_CLIPS, SERPENT_EXPR, renderSerpent } from './figure';

export const jormungandr: CharacterModule = {
  id: 'jormungandr',
  name: 'Jörmungandr',
  title: 'The Midgard Serpent, world-ringing tide-wyrm',
  role: 'hunter',
  version: 'v001',
  heightCm: 12000, // 120 m rearing height
  fitScale: 0.085,
  clips: SERPENT_CLIPS,
  defaultClip: 'idle',
  expressions: Object.keys(SERPENT_EXPR),
  abilities: SERPENT_ABILITIES,
  weaponLabel: 'Venom fangs & dorsal spines',
  weaponStates: { drawn: 'Fangs bared, hood flared', stowed: 'Hood folded', absent: 'Unarmed' },
  portrait: { view: 50, clip: 'idle', frame: 20, expression: 'ancient', cx: 1100, cy: -3300, size: 5200, lighting: 'cinematic' },
  focus: { cx: 200, cy: -3400 },
  abilitySpan: 14000,
  render: renderSerpent,
};
