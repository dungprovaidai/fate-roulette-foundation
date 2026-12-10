import type { CharacterModule } from '../../runtime/types';
import { REAPER_ABILITIES } from './abilities';
import { REAPER_CLIPS } from './clips';
import { REAPER_EXPR, renderReaper } from './figure';

export const grimReaper: CharacterModule = {
  id: 'grim-reaper',
  name: 'The Grim Reaper',
  title: 'Ancient skeletal embodiment of death',
  role: 'hunter',
  version: 'v001',
  heightCm: 270,
  fitScale: 3.0,
  clips: REAPER_CLIPS,
  defaultClip: 'idle',
  expressions: Object.keys(REAPER_EXPR),
  abilities: REAPER_ABILITIES,
  weaponLabel: 'Soul Scythe',
  weaponStates: { drawn: 'Scythe in hand', stowed: 'Scythe slung on levitation', absent: 'Unarmed' },
  portrait: { view: 32, clip: 'idle', frame: 18, expression: 'judgement', cx: 8, cy: -214, size: 170, lighting: 'cinematic' },
  focus: { cx: 20, cy: -140 },
  abilitySpan: 520,
  render: renderReaper,
};
