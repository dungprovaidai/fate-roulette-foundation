// Thầy pháp v001 — public package entry.
import { add, ap } from '../../core/math';
import type { CharacterDef } from '../../core/types';
import { D, REST, SHEATH, draw, sheathFrame } from './design';
import { clipOrder, clips, expressions } from './clips';
import { abilities, abilityOrder } from './abilities';

export const character: CharacterDef = {
  meta: {
    id: 'thay-phap', name: 'The Exorcist', nameVi: 'Thầy pháp', role: 'protector', version: 'v001',
    tagline: 'Where the ward is drawn, the dark stops.', origin: 'Original archetype — Vietnamese-inspired', height: 304,
    palette: ['#2a3963', '#5b2b29', '#d0a24a', '#bb8d69', '#a8302a', '#7b3f2b'],
    lore: {
      powers: ['Protective wards', 'Protective talismans (proposed)', 'Sealing formations (proposed)', 'Spiritual purification (proposed)'],
      limits: ['Proposed: wards require preparation'],
      designNotes: 'Composed middle-aged ritualist: black wrapped headcloth with vermilion band, indigo layered robe with gold hem, red-brown vest with bát-quái medallion, vermilion sash with hanging charms, prayer beads, cream trousers, and a carved peach-wood sword with bronze coins and a red tassel.',
    },
  },
  dims: D, rest: REST,
  weaponRig: { hand: 'R', twoHandDist: 10, sheath: { pos: SHEATH.pos, dir: SHEATH.dir } },
  defaultWeapon: 'drawn', weaponStates: ['drawn', 'sheathed', 'none'],
  clips, clipOrder, defaultClip: 'idle', expressions, abilities, abilityOrder, draw,
  breath: { amp: 0.4, rate: 0.06 },
  portrait: { view: 22, zoom: 1, focus: 'bust', expr: 'neutral', clip: 'idle', time: 0, lighting: 'cinematic' },
  sockets: (sk) => ({
    head: sk.head, eyeL: add(sk.head, ap(sk.Hf, [7.4, 0, 17.8])), eyeR: add(sk.head, ap(sk.Hf, [-7.4, 0, 17.8])), mouth: add(sk.head, ap(sk.Hf, [0, -12.4, 16.6])),
    chest: sk.spine[2].p, back: add(sk.top, ap(sk.C, [0, -24, -16])), handR: sk.wrR, handL: sk.wrL, footL: sk.toeL, footR: sk.toeR,
    root: [sk.root[0], 0, sk.root[2]], aura: sk.hips,
  }),
  weaponSockets: (sk) => {
    const w = sk.weapon ?? sheathFrame(sk);
    const at = (u: number) => add(w.o, ap([w.u[0], 0, 0, w.u[1], 0, 0, w.u[2], 0, 0], [u, 0, 0]));
    return { grip: w.o, guard: at(8), tip: at(106), edgeMid: at(60), pommel: at(-24) };
  },
};
export default character;
