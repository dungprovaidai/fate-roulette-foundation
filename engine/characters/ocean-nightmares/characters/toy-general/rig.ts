// TOY GENERAL — clockwork proportions, stepped (ratcheting) clip library, expressions, abilities.
// Channels: c1 = key-winding speed, c2 = off-hand grip weight, c3 = blade glow / charge heat.
import { TAU } from '../../../../core/math';
import { ClipDef, ClipLib, PoseKey, keyPose, loopPhase } from '../../motion/clips';
import { H_REST, HDims, HPose, gait } from '../../rig/humanoid';
import type { AbilityDef } from '../types';
import type { ExprTable } from '../factory';

export const DIMS: HDims = { hipW: 42, shW: 80, thigh: 52, shin: 48, ankle: 9, foot: 42, torso: 86, neck: 5, headR: 38, upper: 44, fore: 40, hand: 13 };
export const SWORD = { len: 196, grip: 0.14 };

export const REST: HPose = { ...H_REST, lp: 8, la: 44, le: 100, rp: 22, ra: 30, re: 100, wp: 166, wa: 24, c1: 0.2 };
const READY: Partial<HPose> = { crouch: 8, lean: 5, yaw: 18, lfz: 24, rfz: -18, rfx: -6, rp: 64, ra: 8, re: 72, wp: 108, wa: -6, lp: 26, la: 46, le: 104, twist: 10, hy: -8, c1: 0.5 };

type K = PoseKey<HPose>;
const mk = (id: string, label: string, category: ClipDef<HPose>['category'], frames: number, loop: boolean, contacts: Record<string, number>, pose: (t: number) => HPose): ClipDef<HPose> => ({ id, label, category, frames, loop, contacts, pose });
const keyed = (id: string, label: string, category: ClipDef<HPose>['category'], frames: number, contacts: Record<string, number>, keys: K[], loop = false) =>
  mk(id, label, category, frames, loop, contacts, (t) => keyPose(t, keys, REST));
/** stop-motion stepping: time is quantised to `step` frames so joints visibly ratchet */
const stepped = (fn: (t: number) => HPose, step = 2) => (t: number) => fn(Math.floor(t / step) * step);
const sin = Math.sin;

const clips: ClipDef<HPose>[] = [
  mk('idle', 'Idle — at attention, key ticking', 'idle', 96, true, {}, stepped((t) => {
    const p = loopPhase(t, 96), b = sin(p * TAU * 2);
    return { ...REST, py: b * 0.8, hy: Math.round(sin(p * TAU) * 3) * 3, c1: 0.25 };
  })),
  mk('breathe', 'Ambient — spring tremor', 'idle', 60, true, {}, (t) => {
    const p = loopPhase(t, 60), b = sin(p * TAU * 3);
    return { ...REST, py: b * 0.7, lean: b * 0.8, la: 44 + b * 2, ra: 12 + b * 2, hp: b * 1.5, c1: 0.5 };
  }),
  mk('walk', 'Walk — parade march', 'locomotion', 32, true, { footL: 0, footR: 16 }, stepped((t) => {
    const p = loopPhase(t, 32);
    return { ...REST, ...gait(p, { stride: 24, lift: 16, bob: 3, arm: 18, elbow: 0, lean: 1, duty: 0.6, sway: 2.2, twist: 5 }), lp: 8 + sin(p * TAU) * 26, la: 44, le: 100, rp: 30 + sin(p * TAU + Math.PI) * 6, wp: 168, c1: 0.6 } as HPose;
  })),
  mk('run', 'Run — clockwork trundle', 'locomotion', 18, true, { footL: 0, footR: 9 }, (t) => {
    const p = loopPhase(t, 18);
    return { ...REST, ...gait(p, { stride: 40, lift: 30, bob: 8, arm: 46, elbow: 40, lean: 14, duty: 0.42, sway: 3, twist: 10 }), rp: 56, re: 80, wp: 110, wa: 0, brow: -0.4, c1: 1 } as HPose;
  }),
  keyed('turn', 'Turn — heel pivot', 'locomotion', 30, { pivot: 10 }, [
    [0, {}], [6, { hy: 40, crouch: 3, lfy: 5 }, 'outCubic'], [12, { yaw: 60, hy: 20, lfy: 0 }, 'inOutQuad'], [20, { yaw: 120, hy: 6, rfy: 5 }, 'inOutQuad'], [30, { yaw: 180, hy: 0, rfy: 0 }, 'outCubic'],
  ]),
  mk('alert', 'Alert — snap to attention', 'idle', 70, true, {}, stepped((t) => {
    const p = loopPhase(t, 70);
    return { ...REST, ...READY, wp: 150, hy: Math.round(sin(p * TAU) * 6) * 5, eyes: 1.25, brow: 0.3, hp: -3, c1: 0.8 } as HPose;
  })),
  mk('ready', 'Ready — en garde', 'idle', 72, true, {}, (t) => {
    const p = loopPhase(t, 72), b = sin(p * TAU * 2);
    return { ...REST, ...READY, py: b * 0.9, wp: 108 + b * 2, hp: 2, brow: -0.3 } as HPose;
  }),
  keyed('slash', 'Attack I — saber slash', 'attack', 34, { anticipation: 7, contact: 13, release: 20 }, [
    [0, READY],
    [7, { pz: -6, crouch: 12, twist: 30, yaw: 26, rp: 120, ra: 30, re: 60, wp: 150, wa: 40, lfz: 18, rfz: -24, hy: -22, brow: -0.8 }, 'inOutQuad'],
    [13, { pz: 22, crouch: 14, lean: 14, twist: -26, yaw: 6, rp: 70, ra: 8, re: 36, wp: 76, wa: -24, lfz: 40, rfz: -20, mouth: 0.5, brow: -0.9, c3: 1 }, 'outQuint'],
    [19, { pz: 24, rp: 58, wp: 40, wa: -40, c3: 0.5 }, 'outQuad'],
    [34, READY, 'inOutCubic'],
  ]),
  keyed('riposte', 'Attack II — lunging riposte', 'attack', 38, { anticipation: 8, contact: 14, release: 22 }, [
    [0, READY],
    [8, { pz: -10, crouch: 14, twist: 24, rp: 40, re: 120, wp: 98, lfz: 20, rfz: -28, hy: -14, brow: -0.7 }, 'inOutQuad'],
    [14, { pz: 40, crouch: 18, lean: 18, twist: -8, rp: 84, re: 8, wp: 90, wa: 0, lfz: 58, rfz: -24, mouth: 0.4, c3: 1 }, 'outQuint'],
    [22, { pz: 42, rp: 88, re: 5, c3: 0.4 }, 'outQuad'],
    [38, READY, 'inOutCubic'],
  ]),
  keyed('cleave', 'Attack III — leaping cleave', 'attack', 52, { anticipation: 16, contact: 25, release: 34 }, [
    [0, READY],
    [10, { crouch: 24, lean: -4, rp: 118, ra: 12, re: 70, wp: 140, lp: 70, la: 60, le: 90, hp: -4 }, 'inOutQuad'],
    [18, { py: -16, lfy: 14, rfy: 14, lfp: 40, rfp: 40, lean: -12, rp: 160, re: 30, wp: 172, lp: 140, la: 30, le: 40, mouth: 0.7, brow: -1, c3: 1 }, 'outCubic'],
    [25, { py: 4, crouch: 24, lean: 24, pz: 28, lfy: 0, rfy: 0, lfp: 0, rfp: 0, lfz: 40, rfz: -20, rp: 70, re: 14, wp: 20, lp: 80, la: 30, le: 50, mouth: 0.8, c3: 1 }, 'inCubic'],
    [32, { crouch: 22, lean: 22, pz: 30, wp: 14, c3: 0.4 }, 'outQuad'],
    [52, READY, 'inOutCubic'],
  ]),
  keyed('dodge', 'Dodge — spring hop', 'defense', 24, { launch: 5, land: 17 }, [
    [0, REST], [5, { crouch: 20, lean: -6 }, 'inOutQuad'],
    [11, { pz: -44, py: -22, lfy: 20, rfy: 20, lfz: -40, rfz: -44, lfp: 30, rfp: 30, lean: -10, la: 70, ra: 60, lp: 40, rp: 50 }, 'outQuart'],
    [17, { pz: -46, crouch: 16, lfy: 0, rfy: 0, lfp: 0, rfp: 0, lfz: -40, rfz: -44 }, 'inQuad'], [24, REST, 'inOutCubic'],
  ]),
  keyed('defend', 'Defense — blade parry', 'defense', 36, { brace: 8, impact: 14 }, [
    [0, READY],
    [8, { crouch: 14, lean: -6, rp: 92, ra: 18, re: 90, wp: 150, wa: -26, lp: 68, la: 30, le: 100, hy: 0, brow: -0.8, lfz: 18, rfz: -20 }, 'outBack'],
    [14, { pz: -8, lean: -10, c3: 1 }, 'outQuad'], [24, { pz: -3, c3: 0.4 }], [36, READY, 'inOutCubic'],
  ]),
  keyed('hit', 'Hit reaction — rattle', 'reaction', 24, { impact: 3 }, [
    [0, REST], [3, { pz: -14, lean: -14, hp: -14, hy: -10, eyes: 0.3, mouth: 0.5, lp: 50, la: 60, rp: 50, crouch: 6 }, 'outQuart'],
    [7, { pz: -16, lean: -10, hr: 6, hy: 8 }], [11, { pz: -12, lean: -12, hr: -6, hy: -8 }], [24, REST, 'inOutCubic'],
  ]),
  mk('injured', 'Injured — unwinding limp', 'reaction', 80, true, {}, stepped((t) => {
    const p = loopPhase(t, 80), b = sin(p * TAU * 2);
    return { ...REST, crouch: 12, lean: 14, hp: 14, roll: 6 + b * 2, py: b * 1.8, lp: 30, la: 30, le: 70, rp: 40, wp: 176, hy: -8, eyes: 0.55, brow: 0.6, smile: -0.6, lfz: 10, rfz: -12, c1: 0.05 } as HPose;
  })),
  keyed('summon', 'Ability — Muster the Toy Legion', 'ability', 80, { anticipation: 14, contact: 24, release: 30 }, [
    [0, REST],
    [14, { crouch: 12, lean: -6, rp: 150, ra: 16, re: 30, wp: 172, hp: -6, brow: -0.4, mouth: 0.4, c1: 1 }, 'outCubic'],
    [24, { crouch: 20, lean: 12, rp: 70, ra: 6, re: 20, wp: 30, lfy: 12, lfp: 20, rfy: 0, lp: 20, c3: 1, mouth: 0.7, brow: -0.8 }, 'inCubic'],
    [34, { crouch: 18, lfy: 0, lfp: 0, c3: 1, rp: 76, wp: 34 }, 'outBack'],
    [52, { crouch: 4, lean: 2, rp: 120, wp: 120, wa: 20, c3: 0.5, mouth: 0.3 }, 'inOutQuad'],
    [80, REST, 'inOutCubic'],
  ]),
  keyed('shield_form', 'Ability — Shield Formation', 'ability', 84, { anticipation: 12, contact: 26, release: 40 }, [
    [0, REST],
    [12, { rp: 100, ra: 20, re: 60, wp: 130, lp: 80, la: 30, le: 40, crouch: 6, hp: -4, c1: 1 }, 'outCubic'],
    [26, { rp: 82, ra: 10, re: 14, wp: 92, wa: 0, lean: 8, crouch: 10, mouth: 0.6, brow: -0.7, lp: 90, la: 20, le: 20, c3: 1 }, 'outQuint'],
    [48, { c3: 1, rp: 84 }, 'inOutQuad'],
    [84, REST, 'inOutCubic'],
  ]),
  keyed('charge', 'Ability — Mechanical Charge', 'ability', 70, { windup: 22, contact: 30, release: 48 }, [
    [0, READY],
    [16, { crouch: 24, lean: 8, pz: -14, twist: 30, rp: 40, re: 110, wp: 100, c1: 1, c3: 0.6, brow: -1, mouth: 0.3 }, 'inOutQuad'],
    [30, { crouch: 20, lean: 28, pz: 50, twist: -10, rp: 84, re: 10, wp: 88, lfz: 56, rfz: -30, lp: -30, la: 30, le: 60, mouth: 0.8, c1: 1, c3: 1 }, 'outQuint'],
    [48, { crouch: 20, lean: 26, pz: 54, c3: 0.7 }, 'outQuad'],
    [70, READY, 'inOutCubic'],
  ]),
  mk('victory', 'Victory — saber salute', 'emote', 80, true, {}, stepped((t) => {
    const p = loopPhase(t, 80);
    return { ...REST, rp: 140, ra: 16, re: 36, wp: 160, wa: 8, lp: 10, la: 60, le: 100, hp: -6, smile: 0.9, eyes: 0.9, py: Math.round(sin(p * TAU * 2)) * 1.2, c1: 0.4, c3: 0.6 } as HPose;
  })),
  keyed('defeat', 'Defeat — spring runs down', 'emote', 76, { collapse: 30 }, [
    [0, REST], [12, { crouch: 10, lean: 6, hp: 8, eyes: 0.6, c1: 0.1 }, 'outQuad'],
    [36, { crouch: 58, lean: 24, hp: 24, lfz: 30, rfz: -30, rfy: 30, rfp: 60, rp: 20, re: 30, wp: 120, lp: 18, la: 40, eyes: 0.25, brow: 0.8, smile: -0.6, c1: 0 }, 'inOutCubic'],
    [76, { crouch: 62, lean: 28, hp: 28, wp: 90, eyes: 0.1, c1: 0 }, 'outQuad'],
  ]),
];
export const CLIPS: ClipLib<HPose> = Object.fromEntries(clips.map((c) => [c.id, c]));

export const EXPRESSIONS: ExprTable<HPose> = {
  neutral: {},
  angry: { brow: -0.9, eyes: 0.75, mouth: 0.2, smile: -0.5 },
  fearful: { brow: 0.95, eyes: 1.35, mouth: 0.4, smile: -0.3, hp: -4 },
  confident: { brow: -0.25, eyes: 0.9, smile: 0.7, hp: -4 },
  surprised: { brow: 1, eyes: 1.45, mouth: 0.6 },
  exhausted: { brow: 0.4, eyes: 0.5, mouth: 0.2, smile: -0.35, hp: 10 },
  injured: { brow: 0.6, eyes: 0.55, mouth: 0.15, smile: -0.6, hr: 7 },
  stern: { brow: -0.5, eyes: 0.95, smile: -0.15, hp: 2 },
};

export const ABILITIES: AbilityDef[] = [
  { id: 'toy-legion', label: 'Toy Soldier Summoning — Muster the Legion', clip: 'summon', frames: 80, contact: 24, loreStatus: 'proposed', params: { soldiers: 12 }, description: 'The General stamps his saber and a rank of tin soldiers winds up out of a clockwork sigil to stand at attention.' },
  { id: 'shield-formation', label: 'Coordinated Shield Formation', clip: 'shield_form', frames: 84, contact: 26, loreStatus: 'proposed', params: { soldiers: 12 }, description: 'A barked order snaps the soldiers into an interlocked brass-shield arc that flashes with a protective glint.' },
  { id: 'mechanical-charge', label: 'Mechanical Charge', clip: 'charge', frames: 70, contact: 30, loreStatus: 'proposed', params: { distance: 520 }, description: 'The key spins to a blur and the General bursts forward at the head of a wedge of soldiers, trailing sparks and gear teeth.' },
];
export const _t = TAU;
