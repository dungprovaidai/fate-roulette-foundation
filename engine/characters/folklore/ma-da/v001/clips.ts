// Ma Da v001 animation library. Movement language: floating, crawling and swimming transitions.
// Channels: c1 = (unused), c2 = (unused), c3 = underwater float (hair/cloth lift), cut = water-plane clip.
import { TAU } from '../../core/math';
import { Clip, KF, Pose, clipK, clipP, gait } from '../../core/humanoid';
import type { ExprDef, ExprId } from '../../core/types';
import { REST as R } from './design';

const k = (meta: Parameters<typeof clipK>[1], ks: KF[], post?: (t: number, p: Pose) => void) => clipK(R, meta, ks, post);
const CROUCH: Partial<Pose> = { lean: 64, bend: -34, ry: -78, hp: -24, lhx: 16, lhy: 8, lhz: 64, lhc: 0.6, lhs: 1, rhx: -16, rhy: 8, rhz: 58, rhc: 0.6, rhs: 1, lfx: 10, rfx: -10, lfz: -26, rfz: -34, lfy: 0, rfy: 0, hr: -6, c3: 0.6 };

export const clips: Record<string, Clip> = {
  idle: clipP({ id: 'idle', label: 'Idle — hovering drift', cat: 'idle', loop: true, dur: 120 }, (t) => {
    const s = Math.sin((t / 120) * TAU);
    return { ...R, ry: 14 + 5 * s, lfy: 16 + 3 * s, rfy: 12 - 3 * s, lfp: 36, rfp: 30, wave: 3, wph: t * 0.1, hp: 16, hr: -9 + 2 * s, lhz: 14 + 3 * s, rhz: 16 - 3 * s, c3: 0.5 };
  }),
  ambient: k({ id: 'ambient', label: 'Ambient — twitch & slow look', cat: 'idle', loop: true }, [
    [0, { ry: 12, lfy: 14, rfy: 14, lfp: 32, rfp: 32 }], [50, { hy: 0 }], [54, { hy: 26, hr: -18, hp: 8, lhc: 1 }, 'snap'], [100, { hy: 26, hr: -18 }], [104, { hy: -14, hr: 3, hp: 20, lhc: 0.2 }, 'snap'], [150, { hy: 0, hr: -8 }],
  ], (t, p) => { p.wave = 3; p.wph = t * 0.1; p.c3 = 0.5; }),
  walk: clipP({ id: 'walk', label: 'Walk — dragging shamble', cat: 'locomotion', loop: true, dur: 60, speed: 0.93, contacts: [{ f: 0, kind: 'footL' }, { f: 30, kind: 'footR' }] }, (t) => {
    const ph = t / 60, a = gait(ph, 14, 2.5), b = gait(ph + 0.5, 14, 2.5);
    return { ...R, lfz: a.z, lfy: a.y, rfz: b.z, rfy: b.y, lfp: -8, rfp: -8, lfx: 7, rfx: -7, ry: 0 + Math.cos(ph * TAU * 2), lean: 12, bend: 16, twist: 6 * Math.sin(ph * TAU), hp: 18, hr: -9 + 3 * Math.sin(ph * TAU), lhz: 18 + 10 * Math.sin(ph * TAU), rhz: 18 - 10 * Math.sin(ph * TAU), wind: 0.4 };
  }),
  run: clipP({ id: 'run', label: 'Pursuit — gliding swim-lunge', cat: 'locomotion', loop: true, dur: 28, speed: 9, contacts: [] }, (t) => {
    const s = Math.sin((t / 28) * TAU);
    return { ...R, lean: 62, bend: -22, ry: 54, hp: -30, wave: 16, wph: -t * 0.45, lfy: 40, rfy: 36, lfz: -20, rfz: -26, lfp: 50, rfp: 44, lhx: 18, lhy: 142 + 14 * s, lhz: 58, lhc: 0.8, lhs: 1, rhx: -18, rhy: 142 - 14 * s, rhz: 58, rhc: 0.8, rhs: 1, c3: 1, wind: 1, hr: -5 };
  }),
  turn: k({ id: 'turn', label: 'Turn — slow spectral spin', cat: 'locomotion' }, [
    [0, { ry: 12 }], [10, { ry: 16, hy: 70, c3: 0.9 }, 'outCubic'], [28, { yaw: 120, hy: 20, ry: 20, c3: 1 }, 'inOut'], [44, { yaw: 180, hy: 0, ry: 14, c3: 0.5 }, 'outCubic'],
  ], (t, p) => { p.lfy = 12; p.rfy = 12; p.lfp = 34; p.rfp = 34; p.wave = 4; p.wph = t * 0.12; }),
  alert: k({ id: 'alert', label: 'Alert — head snaps, hair lifts', cat: 'idle' }, [
    [0, { ry: 12 }], [4, { ry: 22, hp: -8, hy: 24, hr: 10, lhs: 1, rhs: 1, lhc: 0, rhc: 0, c3: 0.9, lhy: 134, rhy: 134, lhz: 22, rhz: 22 }, 'snap'], [30, { hy: 26 }],
  ], (t, p) => { p.lfy = 14; p.rfy = 14; p.lfp = 34; p.rfp = 34; p.wave = 3; p.wph = t * 0.1; }),
  ready: k({ id: 'ready', label: 'Ready — predator crouch', cat: 'combat', loop: true }, [
    [0, CROUCH], [30, { ...CROUCH, ry: -74, hp: -28, bend: -38 }], [60, CROUCH],
  ], (t, p) => { p.wave = 2; p.wph = t * 0.12; }),
  attack1: k({ id: 'attack1', label: 'Claw rake — lunging swipe', cat: 'combat', contacts: [{ f: 14, kind: 'strike', sock: 'handL' }] }, [
    [0, CROUCH], [9, { ...CROUCH, lean: 50, ry: -66, lhx: 40, lhy: 120, lhz: -10, lhs: 1, lhc: 0, rhx: -8, rhy: 100, rhz: 20, twist: -24, hp: -14 }, 'inOut'],
    [14, { lean: 72, ry: -50, lhx: -26, lhy: 52, lhz: 96, lhc: 0.9, twist: 30, lfz: 6, hp: -34, wave: 8 }, 'snap'], [24, { lhx: -40, lhy: 28, lhz: 72, twist: 36 }, 'outCubic'], [40, CROUCH, 'inOut'],
  ]),
  attack2: k({ id: 'attack2', label: 'Drowning-line lash', cat: 'combat', weapon: 'drawn', contacts: [{ f: 17, kind: 'strike', sock: 'tip' }] }, [
    [0, { ...R, ry: 14, lfy: 16, rfy: 16, lfp: 34, rfp: 34 }], [10, { rhx: -30, rhy: 250, rhz: -40, wp: 62, wy: -20, wo: 0.15, bend: -12, lean: -6, hp: 10, ry: 18 }, 'inOut'],
    [17, { rhx: 14, rhy: 160, rhz: 100, wp: 6, wy: 12, wo: 1, lean: 24, bend: 16, ry: 8, hp: -10 }, 'snap'], [28, { rhz: 70, wo: 0.7, wy: 30 }, 'outCubic'], [46, { ...R, ry: 14, wo: 0, lfy: 16, rfy: 16 }, 'inOut'],
  ], (t, p) => { p.wave = 3; p.wph = t * 0.1; p.c3 = 0.6; }),
  attack3: k({ id: 'attack3', label: 'Dive grab — drag under', cat: 'combat', contacts: [{ f: 30, kind: 'grab', sock: 'handL' }] }, [
    [0, CROUCH], [14, { ...CROUCH, ry: -88, lean: 78, hp: -10, lhx: 30, lhy: 90, lhz: -10, rhx: -30, rhy: 90, rhz: -10 }, 'inOut'],
    [24, { lean: 60, ry: 44, bend: -10, lhx: 20, lhy: 150, lhz: 90, rhx: -20, rhy: 150, rhz: 90, lhs: 1, rhs: 1, lhc: 0, rhc: 0, wave: 12, wph: 3, hp: -26, c3: 1 }, 'outCubic'],
    [30, { ry: 6, lean: 70, lhy: 58, rhy: 58, lhz: 118, rhz: 118, lhc: 1, rhc: 1, hp: -18 }, 'snap'], [44, { lhc: 1, rhc: 1, ry: -10 }], [64, CROUCH, 'inOut'],
  ]),
  dodge: k({ id: 'dodge', label: 'Dodge — liquid slip', cat: 'combat' }, [
    [0, { ry: 14, lfy: 16, rfy: 16, lfp: 34, rfp: 34 }], [10, { rx: 48, side: 20, lean: 16, ry: 18, wave: 14, wph: 2, alpha: 0.45, c3: 1, hr: -18 }, 'outCubic'], [20, { rx: 48, alpha: 0.5 }], [34, { rx: 0, side: 0, lean: 7, alpha: 1, wave: 3, c3: 0.5 }, 'inOut'],
  ]),
  defend: k({ id: 'defend', label: 'Defend — shroud of hair', cat: 'combat', loop: true }, [
    [0, { ry: 12, bend: 24, lean: 10, hp: 24, lhx: 6, lhy: 188, lhz: 30, rhx: -6, rhy: 176, rhz: 34, lhc: 0.8, rhc: 0.8, lfy: 14, rfy: 14, lfp: 36, rfp: 36, c3: 1 }], [40, { bend: 27, ry: 15 }], [80, { bend: 24, ry: 12 }],
  ], (t, p) => { p.wave = 4; p.wph = t * 0.1; }),
  hit: k({ id: 'hit', label: 'Hit — rippling recoil', cat: 'reaction', contacts: [{ f: 3, kind: 'impact' }] }, [
    [0, { ry: 14, lfy: 16, rfy: 16, lfp: 34, rfp: 34 }], [3, { bend: -20, lean: -12, hp: -22, hr: 14, ry: 22, wave: 12, wph: 1, alpha: 0.7 }, 'snap'], [10, { bend: -10, wave: 8, alpha: 0.9 }], [28, { alpha: 1, wave: 3 }, 'inOut'],
  ], (t, p) => { if (t > 3) p.wph = t * 0.5; }),
  injured: k({ id: 'injured', label: 'Injured — one-armed crawl', cat: 'state', loop: true }, [
    [0, { ...CROUCH, lean: 78, ry: -96, lhz: 54, rhz: 34, rhy: 40, rhx: -8, hp: -10, bend: -14, c3: 0.3 }], [30, { lhz: 72, rhz: 22, ry: -92 }], [60, { lhz: 54, rhz: 34, ry: -96 }],
  ]),
  sig1: k({ id: 'sig1', label: 'Emergence — rising through the water plane', cat: 'signature', contacts: [{ f: 30, kind: 'splash', sock: 'root' }] }, [
    [0, { ry: -290, cut: 1, lean: 0, hp: 20, lhy: 100, rhy: 100, c3: 1, alpha: 1 }], [20, { ry: -170, cut: 1, lhy: 150, rhy: 150, lhz: 26, rhz: 26, lhs: 1, rhs: 1, hp: 8 }, 'inCubic'],
    [38, { ry: -10, cut: 1, lhy: 120, rhy: 120, lean: 10, hp: -6, lhx: 28, rhx: -28, lhc: 0, rhc: 0, c3: 1 }, 'outCubic'], [52, { ry: 10, cut: 0, lean: 7, hp: 14, c3: 0.6 }, 'outCubic'], [70, { ry: 14, hp: 16, c3: 0.5, lhx: 22, rhx: -22, lhy: 112, rhy: 112, lhc: 0.4, rhc: 0.4 }],
  ], (t, p) => { p.wave = 6 * (1 - Math.min(1, t / 60)); p.wph = -t * 0.3; p.lfy = 10; p.rfy = 10; p.lfp = 40; p.rfp = 40; }),
  sig2: k({ id: 'sig2', label: 'Spectral hands — arms raised in summons', cat: 'signature' }, [
    [0, { ry: 14 }], [18, { ry: 26, bend: -14, hp: -16, lhx: 52, lhy: 214, lhz: 18, rhx: -52, rhy: 214, rhz: 18, lhs: 1, rhs: 1, lhc: 0, rhc: 0, c3: 1 }, 'outCubic'], [60, { ry: 30, hp: -22, lhy: 226, rhy: 226 }], [80, { ry: 14, c3: 0.5, bend: 13, hp: 15, lhx: 22, rhx: -22, lhy: 112, rhy: 112, lhs: 0.6, rhs: 0.6, lhc: 0.4, rhc: 0.4 }, 'inOut'],
  ], (t, p) => { p.wave = 4; p.wph = t * 0.12; p.lfy = 14; p.rfy = 14; p.lfp = 36; p.rfp = 36; }),
  sig3: k({ id: 'sig3', label: 'Drowning illusion — tide in the lungs', cat: 'signature' }, [
    [0, { ry: 14 }], [16, { ry: 40, bend: -22, hp: -34, lhx: 62, lhy: 176, lhz: 10, rhx: -62, rhy: 176, rhz: 10, lhs: 1, rhs: 1, lhc: 0, rhc: 0, c3: 1 }, 'outCubic'], [70, { ry: 46, hp: -38 }], [90, { ry: 14, c3: 0.5, bend: 13, hp: 15, lhx: 22, rhx: -22, lhy: 112, rhy: 112, lhs: 0.6, rhs: 0.6 }, 'inOut'],
  ], (t, p) => { p.wave = 5; p.wph = t * 0.14; p.lfy = 24; p.rfy = 20; p.lfp = 40; p.rfp = 40; }),
  crawl: clipP({ id: 'crawl', label: 'Crawl — limbs dragging', cat: 'locomotion', loop: true, dur: 40, speed: 1.4 }, (t) => {
    const ph = t / 40, s = Math.sin(ph * TAU), c2 = Math.cos(ph * TAU);
    return { ...R, ...CROUCH, ry: -80 + 2 * c2, lhz: 60 + 22 * s, lhy: 8 + Math.max(0, c2) * 10, rhz: 60 - 22 * s, rhy: 8 + Math.max(0, -c2) * 10, lfz: -26 - 10 * s, rfz: -34 + 10 * s, lfy: Math.max(0, c2) * 6, rfy: Math.max(0, -c2) * 6, twist: 8 * s, hr: -6 + 4 * s, wave: 3, wph: t * 0.16 };
  }),
  swim: clipP({ id: 'swim', label: 'Swim — slow breaststroke glide', cat: 'locomotion', loop: true, dur: 48, speed: 3.2 }, (t) => {
    const ph = t / 48, s = Math.sin(ph * TAU);
    return { ...R, lean: 74, bend: -26, ry: 52, hp: -34, wave: 10, wph: -t * 0.26, lhx: 26 - 22 * Math.max(0, s), lhy: 142, lhz: 92 - 56 * Math.max(0, -s) - 24 * Math.max(0, s), lhs: 1, lhc: 0, rhx: -26 + 22 * Math.max(0, s), rhy: 142, rhz: 92 - 56 * Math.max(0, -s) - 24 * Math.max(0, s), rhs: 1, rhc: 0, lfz: -30 - 10 * s, rfz: -30 + 10 * s, lfy: 30, rfy: 30, lfp: 50, rfp: 50, c3: 1, wind: 0.8 };
  }),
  victory: k({ id: 'victory', label: 'Victory — rising, hair in a halo', cat: 'state' }, [
    [0, { ry: 14 }], [30, { ry: 58, lhx: 64, rhx: -64, lhy: 190, rhy: 190, lhz: 10, rhz: 10, lhs: 1, rhs: 1, lhc: 0, rhc: 0, hp: -26, bend: -16, c3: 1 }, 'outCubic'], [70, { ry: 70, hp: -30, hr: -4 }],
  ], (t, p) => { p.wave = 4; p.wph = t * 0.1; p.lfy = 40 + (p.ry - 14) * 0.5; p.rfy = 36 + (p.ry - 14) * 0.5; p.lfp = 45; p.rfp = 45; }),
  defeat: k({ id: 'defeat', label: 'Defeat — dissolving beneath the surface', cat: 'state' }, [
    [0, { ry: 14 }], [8, { bend: -18, hp: -20, ry: 20, alpha: 0.85 }, 'snap'], [44, { ry: -80, cut: 1, c3: 1, alpha: 0.7, lhy: 180, rhy: 190, lhs: 1, rhs: 1 }, 'inOut'], [80, { ry: -200, cut: 1, alpha: 0, c3: 1 }, 'inCubic'],
  ]),
};
export const clipOrder = ['idle', 'ambient', 'walk', 'run', 'turn', 'alert', 'ready', 'attack1', 'attack2', 'attack3', 'dodge', 'defend', 'hit', 'injured', 'sig1', 'sig2', 'sig3', 'crawl', 'swim', 'victory', 'defeat'];

export const expressions: Record<ExprId, ExprDef> = {
  neutral: { label: 'Neutral — vacant stare', face: { eye: 1.0, brow: 0.3, lift: -0.1, pupil: 0.55, strain: 0.3 } },
  angry: { label: 'Angry', face: { eye: 1.1, squint: 0.2, brow: -1, lift: -0.4, pupil: 0.45, mouth: 0.2, curve: -0.6, strain: 0.4 } },
  fearful: { label: 'Fearful', face: { eye: 1.3, brow: 1, lift: 0.7, pupil: 0.5, mouth: 0.3, strain: 0.5 } },
  confident: { label: 'Confident', face: { eye: 0.9, brow: -0.3, lift: 0.1, curve: 0.5, pupil: 0.6 }, pose: { hp: -6 } },
  surprised: { label: 'Surprised', face: { eye: 1.35, brow: 0.6, lift: 1, mouth: 0.5, pupil: 0.45 } },
  exhausted: { label: 'Exhausted', face: { eye: 0.55, brow: 0.5, lift: -0.4, strain: 1, mouth: 0.15 }, pose: { hp: 8 } },
  injured: { label: 'Injured', face: { eye: 0.7, squint: 0.4, brow: 0.7, strain: 0.9, curve: -0.4 }, pose: { hr: 8 } },
  special: { label: 'Drowned smile — water spills from the mouth', face: { eye: 1.25, brow: 0.5, lift: 0.5, mouth: 0.75, curve: 0.9, pupil: 0.4, special: 1 }, pose: { hp: -8 } },
};
