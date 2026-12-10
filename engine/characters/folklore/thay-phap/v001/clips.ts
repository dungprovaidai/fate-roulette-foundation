// Thầy pháp v001 animation library. Movement language: deliberate ritual gestures and defensive martial arts.
import { TAU } from '../../core/math';
import { Clip, KF, Pose, clipK, clipP, gait } from '../../core/humanoid';
import type { ExprDef, ExprId } from '../../core/types';
import { REST as R } from './design';

const k = (meta: Parameters<typeof clipK>[1], ks: KF[], post?: (t: number, p: Pose) => void) => clipK(R, meta, ks, post);
const GUARD: Partial<Pose> = { lfz: 20, rfz: -18, lfx: 20, rfx: -22, ry: -22, lean: 2, rhx: -14, rhy: 170, rhz: 34, wp: 62, wy: 6, lhx: 16, lhy: 178, lhz: 34, lhc: 0.8, hp: 3 };

export const clips: Record<string, Clip> = {
  idle: k({ id: 'idle', label: 'Idle — centred, mudra at chest', cat: 'idle', loop: true }, [
    [0, {}], [60, { lhy: 195, lhz: 30, hp: 3, bend: 0.6 }], [120, {}],
  ], (t, p) => { p.c1 = Math.sin(t * 0.05); }),
  ambient: k({ id: 'ambient', label: 'Ambient — chanting nod & hand circles', cat: 'idle', loop: true }, [
    [0, {}], [30, { hp: 7, lhx: 20, lhy: 202 }], [60, { hp: 2, lhx: 8, lhy: 194, lhz: 34 }], [90, { hp: 7, lhx: 14, lhy: 198, lhz: 24 }], [120, {}],
  ], (t, p) => { p.c1 = Math.sin(t * 0.1); p.lhs = 0.3 * Math.sin(t * 0.2); }),
  walk: clipP({ id: 'walk', label: 'Walk — measured processional steps', cat: 'locomotion', loop: true, dur: 48, speed: 1.67, contacts: [{ f: 0, kind: 'footL' }, { f: 24, kind: 'footR' }] }, (t) => {
    const ph = t / 48, a = gait(ph, 20, 10), b = gait(ph + 0.5, 20, 10);
    return { ...R, lfz: a.z, lfy: a.y, lfp: a.pitch * 0.5, rfz: b.z, rfy: b.y, rfp: b.pitch * 0.5, lfx: 11, rfx: -11, ry: -6 + Math.cos(ph * TAU * 2), lean: 1, twist: 3 * Math.sin(ph * TAU), hp: 1, wind: 0.15, rhz: 16 + 4 * Math.sin(ph * TAU) };
  }),
  run: clipP({ id: 'run', label: 'Run — robes streaming', cat: 'locomotion', loop: true, dur: 26, speed: 8, contacts: [{ f: 0, kind: 'footL' }, { f: 13, kind: 'footR' }] }, (t) => {
    const ph = t / 26, a = gait(ph, 52, 34), b = gait(ph + 0.5, 52, 34), s = Math.sin(ph * TAU);
    return { ...R, lfz: a.z, lfy: a.y, lfp: a.pitch, rfz: b.z, rfy: b.y, rfp: b.pitch, lfx: 9, rfx: -9, ry: -14 + 4 * Math.cos(ph * TAU * 2), lean: 14, bend: 4, twist: 7 * s, hp: -4, lhx: 22, lhy: 150 + 14 * s, lhz: 8 - 26 * s, lhc: 0.6, rhx: -20, rhy: 142, rhz: -16 + 12 * s, wp: -8, wy: 170, wind: 1 };
  }),
  turn: k({ id: 'turn', label: 'Turn — sword circles, body follows', cat: 'locomotion' }, [
    [0, {}], [8, { hy: 38, rhx: -34, rhy: 150, rhz: 30, wp: 0, wy: -40 }], [14, { hy: 30, yaw: 14, lfy: 5 }], [28, { yaw: 160, hy: 5, rfy: 6, wy: -70 }, 'inOut'], [38, { yaw: 180, hy: 0, wy: 8, wp: -34, rhx: -26, rhy: 128, rhz: 16, lfy: 0, rfy: 0 }, 'outCubic'],
  ]),
  alert: k({ id: 'alert', label: 'Alert — sword rises, eyes sharp', cat: 'idle' }, [
    [0, {}], [5, { hy: 22, hp: -2, ry: -14, rhx: -16, rhy: 150, rhz: 28, wp: 20, lhx: 18, lhy: 176, lhz: 30, lfz: 14, rfz: -12 }, 'snap'], [26, { hy: 24 }],
  ]),
  ready: k({ id: 'ready', label: 'Ready — horse stance, sword high', cat: 'combat', loop: true }, [
    [0, GUARD], [30, { ...GUARD, ry: -25, rhy: 174, lhy: 182 }], [60, GUARD],
  ]),
  attack1: k({ id: 'attack1', label: 'Peach-wood slash with palm thrust', cat: 'combat', contacts: [{ f: 14, kind: 'strike', sock: 'edgeMid' }] }, [
    [0, GUARD], [9, { twist: -24, bend: -4, rhx: -34, rhy: 230, rhz: -10, wp: 66, wy: -28, lhx: 30, lhy: 156, lhz: -6, ry: -24, rfz: -24, lfz: 18 }, 'inOut'],
    [14, { twist: 30, bend: 10, lean: 11, rhx: 4, rhy: 150, rhz: 76, wp: -22, wy: 34, lhx: 8, lhy: 188, lhz: 70, lhc: 0.5, lfz: 42, ry: -26 }, 'snap'], [24, { twist: 38, rhx: 26, rhy: 118, rhz: 50, wp: -52, wy: 66 }, 'outCubic'], [40, GUARD, 'inOut'],
  ]),
  attack2: k({ id: 'attack2', label: 'Palm strike — seal-hand thrust', cat: 'combat', contacts: [{ f: 13, kind: 'strike', sock: 'handL' }] }, [
    [0, GUARD], [8, { lhx: 30, lhy: 170, lhz: -6, twist: -22, lean: -3, ry: -26, rfz: -26, lfz: 14, rhx: -26, rhy: 140, rhz: 20, wp: 20 }, 'inOut'],
    [13, { lhx: 6, lhy: 186, lhz: 84, lhc: 0, lhs: 0, twist: 26, lean: 12, lfz: 46, ry: -24 }, 'snap'], [22, { lhz: 76 }], [36, GUARD, 'inOut'],
  ]),
  attack3: k({ id: 'attack3', label: 'Descending strike — leap & seal slam', cat: 'combat', contacts: [{ f: 30, kind: 'impact', sock: 'tip' }] }, [
    [0, GUARD], [14, { ry: -42, lean: 8, bend: 10, rhx: -22, rhy: 262, rhz: -22, wp: 82, wy: 0, lhx: 24, lhy: 262, lhz: -12, lhc: 0.5, hp: 5 }, 'inOut'],
    [22, { ry: 24, lfy: 30, rfy: 22, rhy: 306, lhy: 300, lean: 0, bend: -4 }, 'outCubic'], [30, { ry: -28, lfy: 0, rfy: 0, lean: 28, bend: 18, lfz: 46, rfz: -14, rhx: -8, rhy: 100, rhz: 82, wp: -50, wy: 0, lhx: 18, lhy: 96, lhz: 70, hp: 10 }, 'snap'],
    [46, { lean: 30, rhz: 80 }, 'outCubic'], [66, GUARD, 'inOut'],
  ]),
  dodge: k({ id: 'dodge', label: 'Dodge — flowing back-step', cat: 'combat', contacts: [{ f: 14, kind: 'footR' }] }, [
    [0, {}], [6, { ry: -14, lean: -3, twist: 10 }], [16, { rz: -44, lean: -10, ry: -10, twist: 16, lfy: 6, rfy: 9, lhx: 34, lhy: 168, lhz: 12, rhy: 150, hr: -5 }, 'outCubic'], [26, { rz: -44, lfy: 0, rfy: 0 }], [38, { rz: 0, lean: 0, ry: -4, twist: 0, hr: 0 }, 'inOut'],
  ]),
  defend: k({ id: 'defend', label: 'Ward stance — crossed block', cat: 'combat', loop: true }, [
    [0, { ...GUARD, rhx: -4, rhy: 218, rhz: 30, wp: 6, wy: 82, lhx: 20, lhy: 204, lhz: 32, lhc: 0, lhs: 0.2, ry: -26, bend: 4 }], [30, { rhy: 220, ry: -27 }], [60, { rhy: 218, ry: -26 }],
  ]),
  hit: k({ id: 'hit', label: 'Hit — staggered, robe flares', cat: 'reaction', contacts: [{ f: 3, kind: 'impact' }] }, [
    [0, {}], [3, { bend: -17, lean: -11, hp: -18, hr: 11, ry: -1, rfz: -16, lhx: 38, lhy: 160, wind: 1 }, 'snap'], [10, { bend: -10, hp: -10 }], [28, {}, 'inOut'],
  ]),
  injured: k({ id: 'injured', label: 'Injured — leaning on the sword', cat: 'state', loop: true }, [
    [0, { lean: 9, bend: 16, hp: 14, hr: 7, ry: -12, lfz: 8, rfz: -10, rhx: -20, rhy: 124, rhz: 30, wp: -80, lhx: 14, lhy: 150, lhz: 14, lhc: 1 }], [45, { bend: 19, hp: 17, ry: -14 }], [90, { bend: 16, hp: 14, ry: -12 }],
  ]),
  sig1: k({ id: 'sig1', label: 'Talismans — draw, flick, ward', cat: 'signature' }, [
    [0, {}], [12, { lhx: 20, lhy: 160, lhz: 12, rhx: -28, rhy: 150, rhz: 10, hp: 4, ry: -12 }], [22, { lhx: 14, lhy: 206, lhz: 36, lhc: 0.5, rhx: -30, rhy: 200, rhz: 34, rhc: 0.5, hp: -2, ry: -16, glow: 0.5 }, 'outCubic'],
    [34, { lhx: 40, lhy: 218, lhz: 40, lhs: 1, lhc: 0, rhx: -40, rhy: 218, rhz: 40, rhs: 1, rhc: 0, ry: -20, bend: -4, glow: 1 }, 'snap'], [64, { glow: 1 }], [84, { lhx: 12, lhy: 192, lhz: 28, lhc: 0.62, lhs: 0, rhx: -26, rhy: 128, rhz: 16, rhc: 0.2, rhs: 0, ry: -4, glow: 0, bend: 0 }, 'inOut'],
  ]),
  sig2: k({ id: 'sig2', label: 'Seal formation — stamp & inscribe', cat: 'signature', contacts: [{ f: 20, kind: 'footL' }] }, [
    [0, {}], [12, { lfy: 24, lhx: 30, lhy: 170, lhz: 20, ry: -10 }], [20, { lfy: 0, ry: -34, lfx: 26, rfx: -26, rhx: -20, rhy: 226, rhz: 40, wp: 78, wy: 0, lhx: 16, lhy: 196, lhz: 36, hp: 6, bend: 5 }, 'snap'],
    [40, { rhx: -50, rhy: 150, rhz: 66, wp: 10, wy: -34, glow: 1, lhy: 202 }], [60, { rhx: 12, rhy: 156, rhz: 70, wp: 8, wy: 40, glow: 1 }], [74, { rhx: -4, rhy: 120, rhz: 84, wp: -88, wy: 0, lhy: 140, lhz: 40, glow: 1, ry: -40, lean: 14, hp: 10 }, 'snap'], [100, { glow: 1 }],
  ]),
  sig3: k({ id: 'sig3', label: 'Purification — prayer and rising light', cat: 'signature', weaponAt: () => 'sheathed' }, [
    [0, {}], [16, { ry: -14, rhx: -8, rhy: 168, rhz: 30, rhc: 0.2, lhx: 8, lhy: 168, lhz: 30, hp: 6, bend: 3 }, 'inOut'], [32, { ry: -20, rhx: -4, rhy: 206, rhz: 32, lhx: 4, lhy: 206, lhz: 32, rhs: 0, hp: -2, bend: -3 }, 'outCubic'],
    [60, { rhx: -50, rhy: 236, rhz: 8, lhx: 50, lhy: 236, lhz: 8, rhs: 1, lhs: 1, rhc: 0, lhc: 0, hp: -12, bend: -8, ry: -10, glow: 1 }, 'outCubic'], [90, { glow: 1, hp: -14 }], [110, { ...{}, rhx: -26, rhy: 128, rhz: 16, lhx: 12, lhy: 192, lhz: 28, rhs: 0, lhs: 0, lhc: 0.62, rhc: 0.2, hp: 2, bend: 0, ry: -4, glow: 0 }, 'inOut'],
  ]),
  victory: k({ id: 'victory', label: 'Victory — fist-and-palm salute', cat: 'state' }, [
    [0, {}], [24, { lhx: 4, lhy: 172, lhz: 36, lhc: 0, rhx: -6, rhy: 172, rhz: 40, rhc: 1, ry: -8, hp: 3 }, 'inOut'], [44, { bend: 22, hp: 20, ry: -10 }, 'inOut'], [70, { bend: 22, hp: 20 }], [90, { bend: 0, hp: 2, ry: -4 }, 'inOut'],
  ], (_t, p) => { p.wp = -34; }),
  defeat: k({ id: 'defeat', label: 'Defeat — kneeling, sword fallen', cat: 'state' }, [
    [0, {}], [8, { bend: -14, lean: -8, hp: -14, ry: -4 }, 'snap'], [34, { ry: -70, lean: 16, bend: 22, hp: 22, rhx: -22, rhy: 100, rhz: 30, wp: -85, lhx: 20, lhy: 90, lhz: 24 }, 'inOut'], [64, { ry: -92, lean: 24, bend: 28, hp: 30, hr: 6, rhy: 94 }, 'outCubic'],
  ]),
};
export const clipOrder = ['idle', 'ambient', 'walk', 'run', 'turn', 'alert', 'ready', 'attack1', 'attack2', 'attack3', 'dodge', 'defend', 'hit', 'injured', 'sig1', 'sig2', 'sig3', 'victory', 'defeat'];

export const expressions: Record<ExprId, ExprDef> = {
  neutral: { label: 'Neutral — composed', face: { eye: 0.85, squint: 0.1, brow: -0.05 } },
  angry: { label: 'Angry', face: { eye: 1.0, squint: 0.3, brow: -1, lift: -0.4, curve: -0.5, mouth: 0.15 } },
  fearful: { label: 'Fearful', face: { eye: 1.25, brow: 0.85, lift: 0.8, mouth: 0.25, pupil: 0.7 } },
  confident: { label: 'Confident', face: { eye: 0.8, squint: 0.2, brow: -0.2, lift: 0.2, curve: 0.5 }, pose: { hp: -3 } },
  surprised: { label: 'Surprised', face: { eye: 1.35, brow: 0.5, lift: 1, mouth: 0.4 } },
  exhausted: { label: 'Exhausted', face: { eye: 0.5, brow: 0.5, lift: -0.3, strain: 1, mouth: 0.2, curve: -0.3 }, pose: { hp: 9 } },
  injured: { label: 'Injured', face: { eye: 0.62, squint: 0.4, brow: 0.7, strain: 0.8, curve: -0.5 }, pose: { hr: 7 } },
  special: { label: 'Chanting — eyes lowered, lips moving', face: { eye: 0.38, brow: 0.1, lift: 0.2, mouth: 0.35, curve: 0.1, special: 1 }, pose: { hp: 5 } },
};
