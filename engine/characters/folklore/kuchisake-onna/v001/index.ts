// Kuchisake-onna v001 — public package entry. Import { character } and register/render via engine/characters.
import { add, ap } from '../../core/math';
import type { CharacterDef } from '../../core/types';
import { D, REST, draw } from './design';
import { clipOrder, clips, expressions } from './clips';
import { abilities, abilityOrder } from './abilities';

export const character: CharacterDef = {
  meta: {
    id: 'kuchisake-onna', name: 'Kuchisake-onna', nameVi: 'Ma miệng rộng', role: 'hunter', version: 'v001',
    tagline: 'Am I pretty?', origin: 'Japanese urban legend — original design interpretation', height: 306,
    palette: ['#b6a692', '#13101f', '#eadfdc', '#7c2a3c', '#c9a55a', '#bcc3d0'],
    lore: {
      powers: ['Psychological pursuit', 'Reflection teleportation (proposed)', 'Silence curse (proposed)'],
      limits: ['Story-specific response rule'],
      designNotes: 'Tall, still and elegant. Aged cotton mask with cursed stitching, gray-beige double-breasted coat, floor-length hair, oversized antique brass-and-steel scissors with red silk cord. Calm until she is not.',
    },
  },
  dims: D, rest: REST,
  weaponRig: { hand: 'R', twoHandDist: -4, sheath: { pos: [20, -4, 6], dir: [0.1, -1, 0.12], roll: 90 } },
  defaultWeapon: 'drawn', weaponStates: ['drawn', 'sheathed', 'none'],
  clips, clipOrder, defaultClip: 'idle', expressions, abilities, abilityOrder, draw,
  breath: { amp: 0.5, rate: 0.07 },
  portrait: { view: 22, zoom: 1, focus: 'bust', expr: 'neutral', clip: 'idle', time: 0, lighting: 'cinematic' },
  sockets: (sk) => ({
    head: sk.head, eyeL: add(sk.head, ap(sk.Hf, [7.4, 0, 17.6])), eyeR: add(sk.head, ap(sk.Hf, [-7.4, 0, 17.6])), mouth: add(sk.head, ap(sk.Hf, [0, -12.6, 16.4])),
    chest: sk.spine[2].p, back: add(sk.top, ap(sk.C, [0, -24, -16])), handR: sk.wrR, handL: sk.wrL, footL: sk.toeL, footR: sk.toeR,
    root: [sk.root[0], 0, sk.root[2]], aura: sk.hips,
  }),
  weaponSockets: (sk) => {
    const w = sk.weapon;
    if (!w) return {} as Record<string, [number, number, number]>;
    const at = (u: number, v = 0) => add(add(w.o, ap([w.u[0], w.v[0], 0, w.u[1], w.v[1], 0, w.u[2], w.v[2], 0], [u, v, 0])), [0, 0, 0]);
    return { grip: w.o, pivot: at(24), tipA: at(152), edgeMid: at(96), handleA: at(-2, -10), handleB: at(-2, 10) };
  },
};
export default character;
