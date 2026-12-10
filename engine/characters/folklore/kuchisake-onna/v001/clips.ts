// Kuchisake-onna v001 animation library. Movement language: unnaturally calm stillness -> explosive, snapping attacks.
import { TAU } from '../../core/math';
import { Clip, KF, Pose, clipK, clipP, gait } from '../../core/humanoid';
import type { ExprDef, ExprId } from '../../core/types';
import { REST as R } from './design';

const k = (meta: Parameters<typeof clipK>[1], ks: KF[], post?: (t: number, p: Pose) => void) => clipK(R, meta, ks, post);
// shared attack stance
const READY: Partial<Pose> = { lfz: 24, rfz: -20, rfx: -15, lfx: 9, lean: 7, bend: 5, hp: 9, hr: 5, rhx: -22, rhy: 192, rhz: 40, wp: 54, wy: -8, wo: 0.35, lhx: 28, lhy: 152, lhz: 34, lhc: 0.7, ry: -5 };

export const clips: Record<string, Clip> = {
  idle: k({ id: 'idle', label: 'Idle — uncanny stillness', cat: 'idle', loop: true }, [
    [0, { lfx: 10, rfx: -10, rfz: -6 }], [70, { hp: 8, hr: 6, bend: 0.8, lhc: 0.25 }], [140, { lfx: 10, rfx: -10, rfz: -6 }],
  ]),
  ambient: k({ id: 'ambient', label: 'Ambient — head snaps & finger twitch', cat: 'idle', loop: true }, [
    [0, { hr: 4, hy: 0 }], [52, { hr: 4 }], [55, { hr: -10, hy: 9, hp: 2 }, 'snap'], [100, { hr: -10, hy: 9 }], [103, { hr: 6, hy: -6, hp: 9 }, 'snap'], [150, { hr: 4, hy: 0 }],
  ], (t, p) => { p.lhc = 0.2 + 0.55 * Math.max(0, Math.sin(t * 0.21)) * (t % 75 < 30 ? 1 : 0); p.lhs = p.lhc; }),
  walk: clipP({ id: 'walk', label: 'Walk — gliding, level head', cat: 'locomotion', loop: true, dur: 48, speed: 2, contacts: [{ f: 0, kind: 'footL' }, { f: 24, kind: 'footR' }] }, (t) => {
    const ph = t / 48, a = gait(ph, 24, 14), b = gait(ph + 0.5, 24, 14);
    return { ...R, lfz: a.z, lfy: a.y, lfp: a.pitch * 0.4, rfz: b.z, rfy: b.y, rfp: b.pitch * 0.4, lfx: 6.5, rfx: -6.5,
      ry: -2 + 1.1 * Math.cos(ph * TAU * 2), lean: 3, twist: 5 * Math.sin(ph * TAU), hipR: 2 * Math.sin(ph * TAU), hp: 6, hy: -4 * Math.sin(ph * TAU), hr: 4,
      lhz: 3 + 9 * Math.sin(ph * TAU), rhz: 9 - 7 * Math.sin(ph * TAU), wp: -50 + 4 * Math.sin(ph * TAU * 2), wy: 6, wind: 0.2 };
  }),
  run: clipP({ id: 'run', label: 'Run — predator sprint', cat: 'locomotion', loop: true, dur: 24, speed: 10.3, contacts: [{ f: 0, kind: 'footL' }, { f: 12, kind: 'footR' }] }, (t) => {
    const ph = t / 24, a = gait(ph, 62, 46), b = gait(ph + 0.5, 62, 46), s = Math.sin(ph * TAU);
    return { ...R, lfz: a.z, lfy: a.y, lfp: a.pitch, rfz: b.z, rfy: b.y, rfp: b.pitch, lfx: 7, rfx: -7, ry: -10 + 5 * Math.cos(ph * TAU * 2), lean: 27, bend: 8, twist: 12 * s, hp: -14, hr: 6, hy: -6 * s,
      lhx: 26, lhy: 150 + 20 * s, lhz: 10 - 36 * s, lhc: 0.8, rhx: -22, rhy: 150, rhz: -26 + 14 * s, wp: -14, wy: 180, wo: 0.2, wind: 1 };
  }),
  turn: k({ id: 'turn', label: 'Turn — head leads, body follows', cat: 'locomotion' }, [
    [0, {}], [8, { hy: 54, hr: -6, hp: 3 }, 'outCubic'], [14, { hy: 40, yaw: 10, lfy: 5 }], [30, { hy: 8, yaw: 150, rfy: 6, twist: -8 }, 'inOut'], [40, { yaw: 180, hy: 0, twist: 0, lfy: 0, rfy: 0 }, 'outCubic'],
  ]),
  alert: k({ id: 'alert', label: 'Alert — snap to prey', cat: 'idle' }, [
    [0, {}], [3, { hy: 30, hr: -11, hp: 3, bend: -2, lhc: 0.8, lhs: 0.8 }, 'snap'], [30, { hy: 32, hr: -12 }],
  ]),
  ready: k({ id: 'ready', label: 'Ready — scissors raised', cat: 'combat', loop: true }, [
    [0, READY], [30, { ...READY, rhy: 197, wo: 0.5, hp: 11, lean: 8.5 }], [60, READY],
  ]),
  attack1: k({ id: 'attack1', label: 'Slash — coiled diagonal cut', cat: 'combat', contacts: [{ f: 15, kind: 'strike', sock: 'tipA' }, { f: 28, kind: 'release' }] }, [
    [0, READY], [9, { twist: -30, bend: -6, lean: -3, rhx: -36, rhy: 242, rhz: -28, wp: 72, wy: -32, rfz: -26, lfz: 22, ry: -5, hp: 4, wo: 0.15 }, 'inOut'],
    [13, { twist: -32, rhz: -30 }], [15, { twist: 38, bend: 16, lean: 15, rhx: 8, rhy: 146, rhz: 84, wp: -20, wy: 38, lfz: 42, rfz: -18, ry: -12, hp: 12, lhx: 34, lhy: 172, lhz: -10, wo: 0 }, 'snap'],
    [25, { twist: 48, rhx: 38, rhy: 108, rhz: 52, wp: -58, wy: 72, lean: 19 }, 'outCubic'], [42, READY, 'inOut'],
  ]),
  attack2: k({ id: 'attack2', label: 'Snip — open-jaw lunge', cat: 'combat', contacts: [{ f: 20, kind: 'strike', sock: 'edgeMid' }] }, [
    [0, READY], [11, { rhx: -24, rhy: 166, rhz: -14, wp: 6, wy: -4, wo: 1, bend: -9, lean: -4, rfz: -24, lfz: 18, ry: -7 }, 'inOut'],
    [16, { rhz: -18 }], [19, { rhx: -8, rhy: 170, rhz: 90, wp: 3, wy: 5, wo: 1, lean: 22, bend: 14, lfz: 54, rfz: -16, ry: -14, hp: 10 }, 'snap'],
    [21, { wo: 0 }, 'snap'], [32, { rhz: 70, lean: 15, wo: 0.05 }, 'outCubic'], [46, READY, 'inOut'],
  ]),
  attack3: k({ id: 'attack3', label: 'Executioner leap — overhead cleave', cat: 'combat', contacts: [{ f: 37, kind: 'impact', sock: 'tipA' }, { f: 37, kind: 'footL' }] }, [
    [0, READY], [14, { ry: -38, lean: 24, bend: 16, lfz: 12, rfz: -12, lfx: 14, rfx: -14, rhx: -26, rhy: 262, rhz: -34, wp: 82, wy: -8, wo: 0.9, hp: 14, lhx: 30, lhy: 170, lhz: -16 }, 'inOut'],
    [20, { ry: -38 }], [29, { ry: 22, lfy: 34, rfy: 26, lean: 8, bend: -4, rhy: 304, rhz: -6, wp: 88, wo: 1, hp: -6, lhy: 220, lhz: 0 }, 'outCubic'],
    [34, { ry: 46, lfy: 50, rfy: 40, rhy: 322 }, 'outQuad'], [37, { ry: -14, lfy: 0, rfy: 0, lfz: 48, rfz: 6, lean: 38, bend: 24, rhx: -6, rhy: 72, rhz: 80, wp: -62, wy: 0, wo: 0.15, hp: 16, lhy: 120, lhz: 40, lhx: 20 }, 'snap'],
    [52, { ry: -26, lean: 34, rhz: 78 }, 'outCubic'], [72, READY, 'inOut'],
  ]),
  dodge: k({ id: 'dodge', label: 'Dodge — boneless side slip', cat: 'combat', contacts: [{ f: 14, kind: 'footL' }] }, [
    [0, R], [6, { ry: -10, lean: -6, bend: -10, side: -8, hr: -5 }], [14, { rx: 36, lean: -14, bend: -14, side: 20, hr: -14, ry: -6, lfy: 8, rfy: 12, lhx: 44, lhy: 170, rhy: 190, rhz: -8, hp: -6 }, 'outCubic'],
    [22, { rx: 36, side: 12, lfy: 0, rfy: 0 }], [32, { rx: 0, side: 0, lean: 0, bend: 0, hr: 4, ry: 0, lhx: 24, lhy: 132, rhy: 128, rhz: 9, hp: 5 }, 'inOut'],
  ]),
  defend: k({ id: 'defend', label: 'Guard — scissors crossed', cat: 'combat', loop: true }, [
    [0, { lean: 8, bend: 10, hp: 12, ry: -10, lfz: 20, rfz: -14, rfx: -14, rhx: -8, rhy: 196, rhz: 42, wp: 6, wy: 82, wo: 0, lhx: 20, lhy: 190, lhz: 44, lhc: 0.9 }],
    [30, { bend: 11, rhy: 198, hp: 13 }], [60, { lean: 8, bend: 10, hp: 12 }],
  ]),
  hit: k({ id: 'hit', label: 'Hit — whiplash recoil', cat: 'reaction', contacts: [{ f: 3, kind: 'impact' }] }, [
    [0, R], [3, { bend: -20, lean: -13, hp: -24, hr: 15, ry: 5, rhy: 146, wp: -56, lhx: 42, lhy: 162, twist: -10 }, 'snap'], [9, { bend: -13, hp: -14, lean: -8 }], [26, R, 'inOut'],
  ]),
  injured: k({ id: 'injured', label: 'Injured — dragging limp', cat: 'state', loop: true }, [
    [0, { lean: 15, bend: 19, hp: 19, hr: 13, ry: -9, lfz: 8, rfz: -16, rfx: -15, twist: 6, rhy: 104, wp: -34, lhx: 14, lhy: 164, lhz: 14, lhc: 1, hy: 6 }],
    [45, { bend: 22, hp: 22, hr: 15, ry: -11, hy: -4 }], [90, { lean: 15, bend: 19, hp: 19, hr: 13, ry: -9, hy: 6 }],
  ]),
  sig1: k({ id: 'sig1', label: 'Mirror Step — gaze into the glass', cat: 'signature' }, [
    [0, R], [14, { rhx: -16, rhy: 236, rhz: 30, wp: 88, wy: 0, wo: 0, hp: 3, hr: 0, bend: -4, lhx: 12, lhy: 206, lhz: 34, lhc: 0.5 }], [28, { lean: 5, hp: 11, hr: 7 }], [44, { lean: 8, hp: 14, bend: 6, hr: 10 }], [60, { hr: 8, hp: 7, lean: 2, rhy: 232 }],
  ]),
  sig2: clipP({ id: 'sig2', label: 'Relentless Pursuit — skittering glide', cat: 'signature', loop: true, dur: 10, speed: 12, contacts: [{ f: 0, kind: 'footL' }, { f: 5, kind: 'footR' }] }, (t) => {
    const ph = t / 10, a = gait(ph, 30, 7), b = gait(ph + 0.5, 30, 7);
    return { ...R, lfz: a.z, lfy: a.y, rfz: b.z, rfy: b.y, lfx: 6, rfx: -6, lean: 30, bend: 10, hp: -20, hr: 13, ry: -8, lhx: 22, lhy: 112, lhz: -22, rhx: -20, rhy: 116, rhz: -26, wp: -26, wy: 180, wo: 0.1, lhc: 0.9, lhs: 0.9, wind: 1, glow: 0.6 };
  }),
  sig3: k({ id: 'sig3', label: 'Hush — the silence curse', cat: 'signature' }, [
    [0, R], [14, { lhx: 6, lhy: 262, lhz: 24, lhc: 0.85, hp: 5, hr: 8, bend: -3, c1: 0.2 }, 'outCubic'], [28, { rhx: -22, rhy: 250, rhz: 30, wp: 76, wy: -10, wo: 1, c1: 0.6, hp: -3 }],
    [44, { c1: 1, lhx: 58, lhy: 202, lhz: 16, lhc: 0.1, lhs: 1, rhx: -60, rhy: 208, rhz: 10, wp: 0, wy: -90, wo: 1, bend: -6, hp: 6, hr: 12, glow: 1 }, 'snap'],
    [78, { glow: 1, hr: 14 }], [90, { c1: 0, glow: 0 }, 'inOut'],
  ]),
  victory: k({ id: 'victory', label: 'Victory — "Am I pretty?"', cat: 'state' }, [
    [0, R], [20, { c1: 1, hr: 17, lean: 3, hp: 9, rhx: -20, rhy: 164, rhz: 42, wp: 22, wy: 0, wo: 0.6 }], [60, { hr: 19, hp: 11, wo: 0.15 }, 'inOut'],
  ], (t, p) => { if (t > 24) p.wo = 0.5 + 0.5 * Math.sin((t - 24) * 0.34); }),
  defeat: k({ id: 'defeat', label: 'Defeat — shuddering collapse', cat: 'state' }, [
    [0, R], [6, { bend: -22, lean: -14, hp: -25, hr: 16, ry: 4 }, 'snap'], [26, { lean: 18, bend: 26, hp: 24, ry: -62, lfz: 20, rfz: -26, rhy: 100, wp: -40, lhy: 120, lhz: 20 }, 'inOut'],
    [52, { lean: 42, bend: 34, hp: 30, ry: -100, lfz: 30, rfz: -30, rhx: -40, rhy: 22, rhz: 40, wp: -6, lhx: 36, lhy: 14, lhz: 46, lhc: 0.3, hr: 18, glow: 0 }, 'outCubic'],
  ]),
};
export const clipOrder = ['idle', 'ambient', 'walk', 'run', 'turn', 'alert', 'ready', 'attack1', 'attack2', 'attack3', 'dodge', 'defend', 'hit', 'injured', 'sig1', 'sig2', 'sig3', 'victory', 'defeat'];

export const expressions: Record<ExprId, ExprDef> = {
  neutral: { label: 'Neutral', face: { eye: 0.85, squint: 0.15, brow: 0.12, pupil: 0.9 } },
  angry: { label: 'Angry', face: { eye: 1.0, squint: 0.35, brow: -0.95, lift: -0.4, pupil: 0.6, mouth: 0 } },
  fearful: { label: 'Fearful', face: { eye: 1.25, brow: 0.95, lift: 0.8, pupil: 0.55, strain: 0.2 } },
  confident: { label: 'Confident', face: { eye: 0.78, squint: 0.35, brow: -0.25, lift: 0.2, gy: -0.12 }, pose: { hp: -5, hr: 3 } },
  surprised: { label: 'Surprised', face: { eye: 1.35, brow: 0.5, lift: 1, pupil: 0.65 } },
  exhausted: { label: 'Exhausted', face: { eye: 0.5, brow: 0.5, lift: -0.3, strain: 1, gy: 0.4 }, pose: { hp: 10, bend: 5 } },
  injured: { label: 'Injured', face: { eye: 0.6, squint: 0.45, brow: 0.7, strain: 0.8, gy: 0.2 }, pose: { hr: 8 } },
  special: { label: '"Am I pretty?" — mask drops', face: { eye: 0.72, squint: 0.8, brow: 0.2, curve: 1, mouth: 0.12, special: 1 }, pose: { c1: 1, hr: 14 } },
};
