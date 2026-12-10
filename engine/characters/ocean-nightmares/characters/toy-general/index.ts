// TOY GENERAL v001 — Protector. Proposed design; not approved, not revealed in any episode.
import { defineCharacter } from '../factory';
import { HPose } from '../../rig/humanoid';
import { draw } from './art';
import { ABILITIES, CLIPS, EXPRESSIONS, REST } from './rig';
import { fx } from './vfx';

export const toyGeneral = defineCharacter<HPose>({
  id: 'toy-general',
  name: 'Toy General',
  nameVi: 'Tướng Quân Đồ Chơi',
  role: 'protector',
  version: 'v001',
  heightM: 0.35,
  unitsHeight: 330,
  silhouetteNote: 'Big-headed clockwork commander: tall plumed shako, broad gold epaulettes, wind-up key, long straight saber.',
  palette: [
    { name: 'Lacquer red', hex: '#b3283a' }, { name: 'Engraved brass', hex: '#dbab45' }, { name: 'Parade navy', hex: '#1d2c5e' },
    { name: 'Porcelain', hex: '#f2dcbc' }, { name: 'Plume', hex: '#e23b4a' }, { name: 'Tin steel', hex: '#cfd9e2' },
  ],
  weapon: { id: 'miniature-saber', label: 'Miniature saber “Tick”', stowedLabel: 'Sheathed at the hip' },
  cams: { full: { cx: 10, cy: -160, h: 380 }, face: { cx: 4, cy: -236, h: 170 }, portrait: { cx: 8, cy: -250, h: 270 } },
  rest: REST,
  clipLib: CLIPS,
  exprTable: EXPRESSIONS,
  abilities: ABILITIES,
  draw,
  fx,
});
