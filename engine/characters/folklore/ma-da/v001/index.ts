// Ma Da v001 — public package entry.
import { add, ap } from '../../core/math';
import type { CharacterDef } from '../../core/types';
import { D, REST, draw } from './design';
import { clipOrder, clips, expressions } from './clips';
import { abilities, abilityOrder } from './abilities';

export const character: CharacterDef = {
  meta: {
    id: 'ma-da', name: 'Ma Da', nameVi: 'Ma Da', role: 'hunter', version: 'v001',
    tagline: 'The river keeps what it takes.', origin: 'Vietnamese folklore — original design interpretation', height: 300,
    palette: ['#9db3bf', '#0d151b', '#8f9b8b', '#2a4332', '#76704f', '#bfe6ff'],
    lore: {
      powers: ['Water-bound haunting', 'Underwater emergence (proposed)', 'Spectral water hands (proposed)', 'Drowning illusions (proposed)'],
      limits: ['Proposed: weaker far from water'],
      designNotes: 'Pale blue-gray drowned woman, hunched and long-limbed. Waterlogged black hair that floats, torn grey-green rags, seaweed, hollow eyes with pinpoint pupils. Carries a rotten drowning line with a rusted hook. Specialised rig: spine undulation, water-plane cut, float channel.',
    },
  },
  dims: D, rest: REST,
  weaponRig: { hand: 'R', twoHandDist: 0 },
  defaultWeapon: 'drawn', weaponStates: ['drawn', 'none'],
  clips, clipOrder, defaultClip: 'idle', expressions, abilities, abilityOrder, draw,
  breath: { amp: 0.8, rate: 0.045 },
  portrait: { view: 20, zoom: 1, focus: 'bust', expr: 'neutral', clip: 'idle', time: 10, lighting: 'moonlit' },
  sockets: (sk) => ({
    head: sk.head, eyeL: add(sk.head, ap(sk.Hf, [7.4, 0, 16.6])), eyeR: add(sk.head, ap(sk.Hf, [-7.4, 0, 16.6])), mouth: add(sk.head, ap(sk.Hf, [0, -12.6, 15.6])),
    chest: sk.spine[2].p, back: add(sk.top, ap(sk.C, [0, -24, -14])), handR: sk.wrR, handL: sk.wrL, footL: sk.toeL, footR: sk.toeR,
    root: [sk.root[0], 0, sk.root[2]], aura: sk.hips, front: [sk.root[0] + ap(sk.B, [0, 0, 70])[0], 0, sk.root[2] + ap(sk.B, [0, 0, 70])[2]],
  }),
  weaponSockets: (sk) => {
    if (!sk.weapon) return {} as Record<string, [number, number, number]>;
    const w = sk.weapon;
    return { grip: w.o, tip: add(w.o, ap([1, 0, 0, 0, 1, 0, 0, 0, 1], [w.u[0] * 130, w.u[1] * 130 - 40 * (1 - Math.abs(w.u[1])), w.u[2] * 130])) };
  },
};
export default character;
