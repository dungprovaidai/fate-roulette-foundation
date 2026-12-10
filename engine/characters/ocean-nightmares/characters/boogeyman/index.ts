// THE BOOGEYMAN v001 — Hunter. Original design inspired by the Vietnamese Ông Ba Bị folk figure. Proposed; not approved.
import { defineCharacter } from '../factory';
import { HPose } from '../../rig/humanoid';
import { draw } from './art';
import { ABILITIES, CLIPS, EXPRESSIONS, REST } from './rig';
import { fx } from './vfx';

export const boogeyman = defineCharacter<HPose>({
  id: 'boogeyman',
  name: 'The Boogeyman',
  nameVi: 'Ông Ba Bị',
  role: 'hunter',
  version: 'v001',
  heightM: 3.2,
  unitsHeight: 600,
  silhouetteNote: 'Impossibly tall stooped shape under a torn conical hat, shredded coat hem, spider-long arms and a sack bigger than its torso.',
  palette: [
    { name: 'Nightcoat', hex: '#221b3d' }, { name: 'Burlap', hex: '#7d6741' }, { name: 'Ash skin', hex: '#8f8c9b' },
    { name: 'Ember eye', hex: '#f2ffb4' }, { name: 'Curse violet', hex: '#9a6bff' }, { name: 'Seal red', hex: '#b22a2a' },
  ],
  weapon: { id: 'cursed-sack', label: 'The Hungry Sack', stowedLabel: 'Tied shut, slung on the back' },
  cams: { full: { cx: 30, cy: -290, h: 700 }, face: { cx: 6, cy: -500, h: 220 }, portrait: { cx: 20, cy: -405, h: 470 } },
  rest: REST,
  clipLib: CLIPS,
  exprTable: EXPRESSIONS,
  abilities: ABILITIES,
  draw,
  fx,
});
