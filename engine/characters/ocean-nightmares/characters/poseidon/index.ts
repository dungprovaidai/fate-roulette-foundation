// POSEIDON v001 — Protector. Public package entry. Proposed design; not approved, not revealed in any episode.
import { defineCharacter } from '../factory';
import { HPose } from '../../rig/humanoid';
import { draw } from './art';
import { ABILITIES, CLIPS, EXPRESSIONS, REST } from './rig';
import { fx } from './vfx';

export const poseidon = defineCharacter<HPose>({
  id: 'poseidon',
  name: 'Poseidon',
  nameVi: 'Hải thần Poseidon',
  role: 'protector',
  version: 'v001',
  heightM: 2.6,
  unitsHeight: 505,
  silhouetteNote: 'Broad-shouldered titan with a spiked coral crown, shell pauldrons, long tide-cloak and a tall three-pronged trident.',
  palette: [
    { name: 'Abyssal teal', hex: '#1b7b8b' }, { name: 'Tide gold', hex: '#d3a64a' }, { name: 'Deep navy', hex: '#10295a' },
    { name: 'Sea silver', hex: '#e9f1f3' }, { name: 'Coral', hex: '#e2655c' }, { name: 'Tide glow', hex: '#7ff8ea' },
  ],
  weapon: { id: 'thalassarch', label: 'Trident “Thalassarch”', stowedLabel: 'Slung across the back' },
  cams: { full: { cx: 0, cy: -255, h: 620 }, face: { cx: 6, cy: -440, h: 200 }, portrait: { cx: 8, cy: -418, h: 400 } },
  rest: REST,
  clipLib: CLIPS,
  exprTable: EXPRESSIONS,
  abilities: ABILITIES,
  draw,
  fx,
});
