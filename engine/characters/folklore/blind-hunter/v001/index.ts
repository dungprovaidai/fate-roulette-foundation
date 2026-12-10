// The Blind Hunter v001 — public package entry.
import { add, ap } from '../../core/math';
import type { CharacterDef } from '../../core/types';
import { D, REST, SHEATH, draw, sheathFrame } from './design';
import { clipOrder, clips, expressions } from './clips';
import { abilities, abilityOrder } from './abilities';

export const character: CharacterDef = {
  meta: {
    id: 'blind-hunter', name: 'The Blind Hunter', nameVi: 'Thợ săn mù', role: 'protector', version: 'v001',
    tagline: 'He hears the lie before it is spoken.', origin: 'Original concept', height: 314,
    palette: ['#2c2f3d', '#17171f', '#c99f82', '#4d2a32', '#c3cad6', '#8a1c2c'],
    lore: {
      powers: ['Heightened hearing', 'Echolocation (proposed)', 'Precision counterattack (proposed)', 'Ground vibration perception (proposed)'],
      limits: ['Cannot see visual cues'],
      designNotes: 'Disciplined, economical. Charcoal travelling coat over black tunic, wide crimson-brown sash, bound leather bracers and shin wraps, silk blindfold with silver stitching, silver blade with three bells on the pommel.',
    },
  },
  dims: D, rest: REST,
  weaponRig: { hand: 'R', twoHandDist: 16, sheath: { pos: SHEATH.pos, dir: SHEATH.dir } },
  defaultWeapon: 'sheathed', weaponStates: ['sheathed', 'drawn', 'none'],
  clips, clipOrder, defaultClip: 'idle', expressions, abilities, abilityOrder, draw,
  breath: { amp: 0.35, rate: 0.065 },
  portrait: { view: 24, zoom: 1, focus: 'bust', expr: 'neutral', clip: 'idle', time: 0, lighting: 'cinematic' },
  sockets: (sk) => ({
    head: sk.head, eyeL: add(sk.head, ap(sk.Hf, [7.4, 0, 17.8])), eyeR: add(sk.head, ap(sk.Hf, [-7.4, 0, 17.8])), mouth: add(sk.head, ap(sk.Hf, [0, -12.4, 16.4])),
    chest: sk.spine[2].p, back: add(sk.top, ap(sk.C, [0, -24, -16])), handR: sk.wrR, handL: sk.wrL, footL: sk.toeL, footR: sk.toeR,
    root: [sk.root[0], 0, sk.root[2]], aura: sk.hips,
  }),
  weaponSockets: (sk) => {
    const w = sk.weapon ?? sheathFrame(sk);
    const at = (u: number) => add(w.o, ap([w.u[0], 0, 0, w.u[1], 0, 0, w.u[2], 0, 0], [u, 0, 0]));
    return { grip: w.o, guard: at(8), tip: at(122), edgeMid: at(66), pommel: at(-26) };
  },
};
export default character;
