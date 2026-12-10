// The Blind Hunter v001 animation library. Movement language: defensive, economical, tactically precise.
import { TAU } from '../../core/math';
import { Clip, KF, Pose, clipK, clipP, gait } from '../../core/humanoid';
import type { ExprDef, ExprId } from '../../core/types';
import { REST as R } from './design';

const k = (meta: Parameters<typeof clipK>[1], ks: KF[], post?: (t: number, p: Pose) => void) => clipK(R, meta, ks, post);
const DRAWN: Partial<Pose> = { rhx: -10, rhy: 176, rhz: 38, wp: 8, wy: 4, wr: 0, grip2: 1, lfz: 18, rfz: -16, lfx: 10, rfx: -17, lean: 3, ry: -11, hp: 2, lhc: 0.8 };
const D = (m: object) => ({ weaponAt: (t: number) => (t < (m as { at: number }).at ? 'sheathed' : 'drawn') as 'sheathed' | 'drawn' });

export const clips: Record<string, Clip> = {
  idle: k({ id: 'idle', label: 'Idle — hand on hilt, listening', cat: 'idle', loop: true }, [
    [0, { hy: -5, hr: 1 }], [60, { hy: 5, hr: -2 }], [120, { hy: -5, hr: 1 }],
  ]),
  ambient: k({ id: 'ambient', label: 'Ambient — head cock & bell sway', cat: 'idle', loop: true }, [
    [0, {}], [40, { hy: 17, hr: -8, hp: -2 }], [75, { hy: 17, hr: -8 }], [110, { hy: -13, hr: 6, hp: 1 }], [140, { hy: -13, hr: 6 }], [170, {}],
  ], (t, p) => { p.c1 = Math.max(0, Math.sin(t * 0.25)) * (t % 85 < 30 ? 1 : 0); p.rhz += p.c1 * 1.5; }),
  walk: clipP({ id: 'walk', label: 'Walk — quiet heel-to-toe', cat: 'locomotion', loop: true, dur: 44, speed: 1.82, contacts: [{ f: 0, kind: 'footL' }, { f: 22, kind: 'footR' }] }, (t) => {
    const ph = t / 44, a = gait(ph, 20, 9), b = gait(ph + 0.5, 20, 9);
    return { ...R, lfz: a.z, lfy: a.y, lfp: a.pitch * 0.5, rfz: b.z, rfy: b.y, rfp: b.pitch * 0.5, lfx: 10, rfx: -10, ry: -7 + 0.9 * Math.cos(ph * TAU * 2), lean: 2, twist: 3 * Math.sin(ph * TAU), hy: -2 * Math.sin(ph * TAU), hp: 1, wind: 0.1 };
  }),
  run: clipP({ id: 'run', label: 'Run — low, balanced sprint', cat: 'locomotion', loop: true, dur: 26, speed: 8.3, contacts: [{ f: 0, kind: 'footL' }, { f: 13, kind: 'footR' }] }, (t) => {
    const ph = t / 26, a = gait(ph, 54, 36), b = gait(ph + 0.5, 54, 36), s = Math.sin(ph * TAU);
    return { ...R, lfz: a.z, lfy: a.y, lfp: a.pitch, rfz: b.z, rfy: b.y, rfp: b.pitch, lfx: 9, rfx: -9, ry: -14 + 4 * Math.cos(ph * TAU * 2), lean: 17, bend: 6, twist: 6 * s, hp: -8, hy: -3 * s, wind: 1 };
  }),
  turn: k({ id: 'turn', label: 'Turn — compact pivot', cat: 'locomotion' }, [
    [0, {}], [6, { hy: 24, ry: -10 }], [10, { yaw: 20, hy: 20, lfy: 4 }], [22, { yaw: 160, hy: 4, rfy: 5, ry: -9 }, 'inOut'], [30, { yaw: 180, hy: 0, lfy: 0, rfy: 0, ry: -6 }, 'outCubic'],
  ]),
  alert: k({ id: 'alert', label: 'Alert — drop into stance', cat: 'idle' }, [
    [0, {}], [4, { ry: -18, lean: 4, hy: 22, hr: -9, hp: -4, rhx: 16, rhz: 22, lfz: 16, rfz: -14 }, 'snap'], [24, { hy: 24 }],
  ]),
  ready: k({ id: 'ready', label: 'Ready — drawn, centre guard', cat: 'combat', loop: true, weapon: 'drawn' }, [
    [0, DRAWN], [30, { ...DRAWN, ry: -12, rhy: 177, hp: 3 }], [60, DRAWN],
  ]),
  attack1: k({ id: 'attack1', label: 'Draw-cut — iai', cat: 'combat', ...D({ at: 11 }), contacts: [{ f: 15, kind: 'strike', sock: 'edgeMid' }, { f: 11, kind: 'release' }] }, [
    [0, {}], [9, { ry: -15, lfz: 18, rfz: -22, rfx: -16, twist: 12, rhx: 18, rhy: 158, rhz: 30, lhx: 28, lhy: 150, lhz: 8, wp: 0, wy: 82, hp: 2 }, 'inOut'],
    [11, { wp: 0, wy: 84 }], [15, { twist: -34, bend: 8, lean: 12, lfz: 44, rfz: -14, ry: -17, rhx: -24, rhy: 170, rhz: 72, wp: 0, wy: -66, wr: 0, lhx: 24, lhy: 150, lhz: -10 }, 'snap'],
    [25, { twist: -40, rhx: -52, rhy: 156, rhz: 38, wy: -108, lean: 14 }, 'outCubic'], [40, { ...DRAWN, grip2: 0 }, 'inOut'],
  ]),
  attack2: k({ id: 'attack2', label: 'Thrust — economical tsuki', cat: 'combat', weapon: 'drawn', contacts: [{ f: 15, kind: 'strike', sock: 'tip' }] }, [
    [0, DRAWN], [10, { ...DRAWN, rhx: -22, rhy: 168, rhz: 6, rfz: -24, lfz: 10, ry: -15, wp: 4, wy: 4, grip2: 1 }, 'inOut'],
    [15, { rhx: -10, rhy: 173, rhz: 80, lfz: 54, rfz: -12, lean: 15, bend: 8, ry: -17, wp: 2, wy: 2 }, 'snap'], [23, { rhz: 78 }], [38, DRAWN, 'inOut'],
  ]),
  attack3: k({ id: 'attack3', label: 'Overhead cleave — two-handed', cat: 'combat', weapon: 'drawn', contacts: [{ f: 28, kind: 'impact', sock: 'tip' }] }, [
    [0, DRAWN], [16, { rhx: -14, rhy: 266, rhz: 2, wp: 72, wy: 0, grip2: 1, lean: -5, bend: -9, ry: -6, rfz: -24, lfz: 10, hp: -2 }, 'inOut'],
    [22, { rhy: 268 }], [28, { rhy: 162, rhz: 80, wp: -12, lean: 25, bend: 18, lfz: 54, rfz: -12, ry: -24, hp: 8 }, 'snap'], [38, { wp: -30, lean: 28 }, 'outCubic'], [58, DRAWN, 'inOut'],
  ]),
  dodge: k({ id: 'dodge', label: 'Dodge — minimal sidestep', cat: 'combat', contacts: [{ f: 12, kind: 'footR' }] }, [
    [0, {}], [4, { ry: -13, lean: -4, side: -5 }], [12, { rx: 30, side: 10, lean: -7, ry: -12, lfy: 4, rfy: 7, hr: -6, hy: 14 }, 'outCubic'], [20, { rx: 30, side: 6, lfy: 0, rfy: 0 }], [30, { rx: 0, side: 0, lean: 0, ry: -6, hr: 0, hy: 0 }, 'inOut'],
  ]),
  defend: k({ id: 'defend', label: 'Guard — vertical parry stance', cat: 'combat', loop: true, weapon: 'drawn' }, [
    [0, { ...DRAWN, rhx: -6, rhy: 160, rhz: 30, wp: 76, wy: 14, grip2: 0.7, ry: -16, bend: 5, hp: 5 }], [25, { rhy: 162, ry: -17 }], [50, { rhy: 160, ry: -16 }],
  ]),
  hit: k({ id: 'hit', label: 'Hit — absorbed recoil', cat: 'reaction', contacts: [{ f: 3, kind: 'impact' }] }, [
    [0, {}], [3, { bend: -14, lean: -9, hp: -16, hr: 9, ry: -2, rfz: -14 }, 'snap'], [9, { bend: -8, hp: -9 }], [24, {}, 'inOut'],
  ]),
  injured: k({ id: 'injured', label: 'Injured — guarded limp', cat: 'state', loop: true }, [
    [0, { lean: 10, bend: 15, hp: 12, hr: -8, ry: -14, lfz: 10, rfz: -12, lhx: 14, lhy: 150, lhz: 16, lhc: 1, rhx: 14, rhy: 142, twist: 4 }], [45, { bend: 18, hp: 15, ry: -16 }], [90, { lean: 10, bend: 15, hp: 12, ry: -14 }],
  ]),
  sig1: k({ id: 'sig1', label: 'Echolocation — listening pulse', cat: 'signature' }, [
    [0, {}], [10, { hp: -9, hy: 0, ry: -12, lhx: 22, lhy: 148, lhz: 18 }], [20, { hp: -9, hy: -22, hr: 6, lhx: 12, lhy: 274, lhz: 4, lhc: 0.4 }, 'outCubic'], [38, { hy: 22, hr: -6 }], [56, { hy: 0, hr: 0, hp: -4 }], [72, {}, 'inOut'],
  ], (t, p) => { p.c1 = t > 8 && t < 40 ? 1 : 0; }),
  sig2: k({ id: 'sig2', label: 'Precision counter — parry & riposte', cat: 'signature', weapon: 'drawn', contacts: [{ f: 18, kind: 'impact', sock: 'edgeMid' }, { f: 27, kind: 'strike', sock: 'tip' }] }, [
    [0, DRAWN], [12, { rhx: -4, rhy: 172, rhz: 34, wp: 70, wy: 28, grip2: 0.8, ry: -18, lfz: 14, rfz: -20, side: 6 }, 'inOut'],
    [18, { rhx: -2, rhy: 178, rhz: 38, wp: 62, wy: 40, rx: 12 }, 'snap'], [22, { rhx: -14, rhy: 168, rhz: 14, wp: 4, wy: 4, rx: 12, rfz: -26, lean: -2 }, 'inOut'],
    [27, { rhx: -10, rhy: 170, rhz: 84, wp: 2, wy: 2, lfz: 56, rfz: -10, lean: 16, ry: -18, rx: 12 }, 'snap'], [38, { rhz: 80 }], [50, { ...DRAWN, rx: 0 }, 'inOut'],
  ]),
  sig3: k({ id: 'sig3', label: 'Ground Sense — blade planted, palm down', cat: 'signature', weapon: 'drawn' }, [
    [0, DRAWN], [14, { ry: -26, lean: 8, rhx: -10, rhy: 126, rhz: 28, wp: -85, wy: 0, grip2: 0, lfz: 14, rfz: -14 }, 'inOut'],
    [30, { ry: -36, lean: 24, bend: 12, hp: -8, lhx: 22, lhy: 18, lhz: 40, lhc: 0, lhs: 0.6, rhy: 124 }, 'outCubic'], [56, { hp: -10, hr: 5 }], [70, { ry: -30, lean: 20 }],
  ]),
  victory: k({ id: 'victory', label: 'Victory — sheathe and breathe', cat: 'state', weaponAt: (t) => (t < 24 ? 'drawn' : 'sheathed') }, [
    [0, DRAWN], [22, { rhx: 10, rhy: 168, rhz: 30, wp: 0, wy: 80, grip2: 0, lhx: 26, lhy: 152, lhz: 12, ry: -9, lean: 0 }, 'inOut'], [34, { rhx: 14, rhy: 156, rhz: 25, lhx: 25, lhy: 146 }], [60, { hp: 7, ry: -4, lfz: 0, rfz: -4 }, 'inOut'],
  ], (t, p) => { p.c1 = t > 30 ? Math.max(0, Math.sin((t - 30) * 0.5)) : 0; }),
  defeat: k({ id: 'defeat', label: 'Defeat — kneeling, bells silenced', cat: 'state', weapon: 'drawn' }, [
    [0, DRAWN], [8, { bend: -14, lean: -8, hp: -12, ry: -4, rhz: 30 }, 'snap'], [30, { ry: -66, lean: 18, bend: 20, hp: 22, rhx: -12, rhy: 118, rhz: 24, wp: -86, grip2: 0, lfz: 22, rfz: -20, lhx: 18, lhy: 74, lhz: 22 }, 'inOut'],
    [60, { ry: -86, lean: 26, bend: 26, hp: 30, hr: -6, rhy: 112 }, 'outCubic'],
  ]),
};
export const clipOrder = ['idle', 'ambient', 'walk', 'run', 'turn', 'alert', 'ready', 'attack1', 'attack2', 'attack3', 'dodge', 'defend', 'hit', 'injured', 'sig1', 'sig2', 'sig3', 'victory', 'defeat'];

export const expressions: Record<ExprId, ExprDef> = {
  neutral: { label: 'Neutral — stoic', face: { brow: 0.05, curve: 0, mouth: 0 } },
  angry: { label: 'Angry', face: { brow: -1, lift: -0.5, curve: -0.6, mouth: 0.1 } },
  fearful: { label: 'Fearful', face: { brow: 0.9, lift: 0.8, curve: -0.3, mouth: 0.25 } },
  confident: { label: 'Confident', face: { brow: -0.2, lift: 0.1, curve: 0.55 }, pose: { hr: -4 } },
  surprised: { label: 'Surprised', face: { brow: 0.5, lift: 1, mouth: 0.45 } },
  exhausted: { label: 'Exhausted', face: { brow: 0.6, lift: -0.3, mouth: 0.3, curve: -0.3, strain: 1 }, pose: { hp: 9 } },
  injured: { label: 'Injured', face: { brow: 0.75, lift: -0.1, mouth: 0.15, curve: -0.6, strain: 0.8 }, pose: { hr: 7 } },
  special: { label: 'Listening — head tilted, lips parted', face: { brow: 0.35, lift: 0.7, mouth: 0.12, curve: 0.05, special: 1 }, pose: { hr: -9, hy: 8, hp: -3 } },
};
