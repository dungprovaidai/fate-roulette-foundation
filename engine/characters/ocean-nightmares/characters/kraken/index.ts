// KRAKEN v001 — Hunter. Colossal tentacle-rig creature (~24 m). Proposed design; not approved, not revealed in any episode.
import { defineCharacter } from '../factory';
import { impactTremor } from '../../scale/giant';
import { draw } from './art';
import { ABILITIES, CLIPS, EXPRESSIONS, KPose, REST } from './rig';
import { fx } from './vfx';

export const kraken = defineCharacter<KPose>({
  id: 'kraken',
  name: 'Kraken',
  nameVi: 'Thủy quái Kraken',
  role: 'hunter',
  version: 'v001',
  heightM: 24,
  unitsHeight: 830,
  silhouetteNote: 'Bullet-shaped mantle with side fins towering over two huge amber eyes and a ring of eight coiling, sucker-lined arms.',
  palette: [
    { name: 'Mantle plum', hex: '#6a2c56' }, { name: 'Head rose', hex: '#85405f' }, { name: 'Sucker flesh', hex: '#e6b8aa' },
    { name: 'Eye amber', hex: '#ffcf55' }, { name: 'Biolume', hex: '#5ff2e0' }, { name: 'Horn', hex: '#2a1420' },
  ],
  weapon: { id: 'tentacles', label: 'Eight tentacles (innate)', stowedLabel: 'Coiled at rest' },
  cams: { full: { cx: 0, cy: -330, h: 1240 }, face: { cx: 0, cy: -300, h: 380 }, portrait: { cx: 0, cy: -380, h: 920 } },
  rest: REST,
  clipLib: CLIPS,
  exprTable: EXPRESSIONS,
  abilities: ABILITIES,
  draw,
  fx,
});

/** Camera-shake suggestion for hosts: tremor produced by the heavy clips' contact frames. */
export const krakenTremor = (clip: string, frame: number, clipStart = 0) => {
  const c = kraken.contactFrames(clip).contact;
  return c === undefined ? { x: 0, y: 0, amp: 0 } : impactTremor(frame, clipStart + c, clip === 'slam' ? 22 : 12);
};
