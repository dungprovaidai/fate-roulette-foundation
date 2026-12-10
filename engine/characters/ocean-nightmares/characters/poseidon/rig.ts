// POSEIDON — rig proportions, clip library, expressions and abilities.
// Channels: c1 = eye glow, c2 = two-hand grip weight (left hand snaps to the shaft), c3 = trident charge glow.
import { TAU } from '../../../../core/math';
import { ClipDef, ClipLib, PoseKey, keyPose, loopPhase } from '../../motion/clips';
import { H_REST, HDims, HPose, gait } from '../../rig/humanoid';
import type { AbilityDef } from '../types';
import type { ExprTable } from '../factory';

export const DIMS: HDims = { hipW: 64, shW: 132, thigh: 118, shin: 114, ankle: 14, foot: 64, torso: 152, neck: 17, headR: 41, upper: 90, fore: 82, hand: 26 };
export const WEAPON = { len: 450, grip: 0.4 };

export const REST: HPose = { ...H_REST, lp: 6, la: 13, le: 22, rp: 16, ra: 11, re: 38, wp: 180, wa: 3, crouch: 0, c2: 0 };
const READY: Partial<HPose> = { crouch: 18, lean: 5, yaw: 16, lfz: 42, rfz: -30, lfx: 8, rfx: -14, rp: 52, ra: 4, re: 60, wp: 98, wa: -4, lp: 50, la: 20, le: 70, c2: 1, twist: 8, hy: -12, brow: -0.3 };

type K = PoseKey<HPose>;
const mk = (id: string, label: string, category: ClipDef<HPose>['category'], frames: number, loop: boolean, contacts: Record<string, number>, pose: (t: number) => HPose): ClipDef<HPose> => ({ id, label, category, frames, loop, contacts, pose });
const keyed = (id: string, label: string, category: ClipDef<HPose>['category'], frames: number, contacts: Record<string, number>, keys: K[], loop = false) =>
  mk(id, label, category, frames, loop, contacts, (t) => keyPose(t, keys, REST));
const sin = Math.sin;

const clips: ClipDef<HPose>[] = [
  mk('idle', 'Idle — trident planted', 'idle', 150, true, {}, (t) => {
    const p = loopPhase(t, 150), b = sin(p * TAU);
    return { ...REST, py: b * 1.6, lean: b * 0.7, lp: 6 + b * 1.5, le: 22 + b * 2, rp: 16 + b * 1.2, hy: sin(p * TAU * 0.5) * 7, hp: b * 1.5, c1: 0.25 + 0.1 * b, la: 13 + b * 1.4 };
  }),
  mk('breathe', 'Breathing — deep tide breath', 'idle', 110, true, {}, (t) => {
    const p = loopPhase(t, 110), b = sin(p * TAU), b2 = Math.max(0, b);
    return { ...REST, py: -b2 * 2.6, lean: -b2 * 1.6, lp: 8 + b2 * 5, rp: 18 + b2 * 3, la: 13 + b2 * 6, ra: 12 + b2 * 6, hp: -b2 * 4, eyes: 0.88, c1: 0.4 + 0.3 * b2, hy: 4 };
  }),
  mk('walk', 'Walk — regal stride', 'locomotion', 46, true, { footL: 0, footR: 23 }, (t) => {
    const p = loopPhase(t, 46);
    const g = gait(p, { stride: 44, lift: 24, bob: 4.5, arm: 13, elbow: 6, lean: 2, duty: 0.6, sway: 1.4, twist: 5 });
    return { ...REST, ...g, rp: 22 + sin(p * TAU) * 3, re: 44, wp: 178 + sin(p * TAU * 2) * 3, hy: sin(p * TAU) * -3, c1: 0.3 } as HPose;
  }),
  mk('run', 'Run — surging charge', 'locomotion', 28, true, { footL: 0, footR: 14 }, (t) => {
    const p = loopPhase(t, 28);
    const g = gait(p, { stride: 84, lift: 58, bob: 16, arm: 58, elbow: 52, lean: 15, duty: 0.38, sway: 2.5, twist: 12 });
    return { ...REST, ...g, rp: 54 + sin(p * TAU) * 6, ra: 6, re: 70, wp: 118, wa: 0, hp: -4, brow: -0.4, mouth: 0.15, c1: 0.7 } as HPose;
  }),
  keyed('turn', 'Turn — about face', 'locomotion', 40, { pivot: 14 }, [
    [0, {}], [8, { hy: 38, twist: 16, crouch: 6, lfx: -6, lfy: 8 }, 'outCubic'], [24, { yaw: 120, hy: 10, twist: -6, crouch: 10, lfy: 0 }, 'inOutCubic'], [40, { yaw: 180, hy: 0, twist: 0, crouch: 0 }, 'outCubic'],
  ]),
  mk('alert', 'Alert — scanning the waves', 'idle', 84, true, {}, (t) => {
    const p = loopPhase(t, 84);
    return { ...REST, ...READY, wp: 150, c2: 0.8, crouch: 10, hy: sin(p * TAU) * 30, hp: -3, eyes: 1.25, brow: 0.2, py: sin(p * TAU * 2) * 1.2, c1: 0.6 } as HPose;
  }),
  mk('ready', 'Ready — trident guard', 'idle', 90, true, {}, (t) => {
    const p = loopPhase(t, 90), b = sin(p * TAU);
    return { ...REST, ...READY, py: b * 1.4, wp: 98 + b * 2, wa: -4 + b * 1.5, hp: 3, c1: 0.55 } as HPose;
  }),
  keyed('jab', 'Attack I — trident thrust', 'attack', 40, { anticipation: 8, contact: 15, release: 24 }, [
    [0, READY],
    [8, { pz: -14, crouch: 26, lean: -3, rp: 36, re: 108, wp: 97, lp: 40, le: 96, twist: 24, yaw: 22, lfz: 34, rfz: -42, hy: -16, brow: -0.6, eyes: 0.9 }, 'inOutQuad'],
    [15, { pz: 50, crouch: 30, lean: 17, rp: 86, re: 6, wp: 90, lp: 74, le: 30, twist: -12, lfz: 72, rfz: -36, hp: 6, mouth: 0.45, brow: -0.9, c3: 1 }, 'outQuint'],
    [22, { pz: 54, rp: 90, re: 3, lfz: 74, mouth: 0.3, c3: 0.6 }, 'outQuad'],
    [40, READY, 'inOutCubic'],
  ]),
  keyed('sweep', 'Attack II — sweeping haft', 'attack', 48, { anticipation: 10, contact: 19, release: 30 }, [
    [0, READY],
    [10, { twist: 46, yaw: 30, crouch: 28, lean: 4, rp: 76, ra: 60, re: 40, wp: 92, wa: 78, lp: 80, la: 40, le: 70, rfz: -44, lfz: 28, pz: -10, hy: -30, brow: -0.7 }, 'inOutQuad'],
    [19, { twist: -44, yaw: -4, crouch: 26, lean: 12, rp: 70, ra: 14, re: 30, wp: 90, wa: -58, lp: 66, la: 20, le: 50, lfz: 56, rfz: -38, pz: 26, hy: 22, mouth: 0.4, brow: -0.9, c3: 0.8 }, 'outQuint'],
    [28, { twist: -58, wa: -86, pz: 30, lean: 8, c3: 0.3 }, 'outQuad'],
    [48, READY, 'inOutCubic'],
  ]),
  keyed('slam', 'Attack III — tidal crash', 'attack', 70, { anticipation: 20, contact: 30, release: 42 }, [
    [0, READY],
    [10, { crouch: 34, lean: -6, pz: -16, rp: 110, ra: 14, re: 70, wp: 140, wa: 0, lp: 100, le: 60, la: 22, c2: 1, hp: -6, hy: 0, twist: 0, yaw: 8, lfz: 20, rfz: -26 }, 'inOutQuad'],
    [20, { crouch: -4, lean: -14, pz: -22, rp: 158, ra: 18, re: 22, wp: 172, lp: 150, le: 20, la: 16, lfy: 0, rfy: 0, lfz: 12, rfz: -18, hp: -10, brow: -1, mouth: 0.6, eyes: 1.2, c3: 1, c1: 1 }, 'outCubic'],
    [30, { crouch: 40, lean: 26, pz: 46, rp: 72, ra: 6, re: 12, wp: 28, lp: 80, le: 24, lfz: 62, rfz: -42, hp: 14, mouth: 0.8, c3: 1 }, 'inCubic'],
    [38, { crouch: 42, lean: 24, pz: 48, wp: 22, c3: 0.5 }, 'outQuad'],
    [70, READY, 'inOutCubic'],
  ]),
  keyed('dodge', 'Dodge — tide sidestep', 'defense', 30, { launch: 6, land: 20 }, [
    [0, REST], [6, { crouch: 30, lean: -8, px: 0, rfx: -6, lfx: -6, rp: 30, re: 60, c2: 0, wp: 160, hy: 14 }, 'inOutQuad'],
    [13, { px: -64, crouch: 4, lean: -6, lfx: -70, rfx: -70, lfy: 26, rfy: 40, lfp: 20, rfp: 30, twist: 24, roll: -10, rp: 60, re: 50, wp: 140, la: 46, ra: 40, lp: 30 }, 'outQuart'],
    [20, { px: -66, crouch: 22, lfx: -68, rfx: -68, lfy: 0, rfy: 0, lfp: 0, rfp: 0, roll: -4, twist: 10 }, 'inQuad'],
    [30, REST, 'inOutCubic'],
  ]),
  keyed('defend', 'Defense — trident parry', 'defense', 44, { brace: 10, impact: 18 }, [
    [0, READY],
    [10, { crouch: 24, lean: -7, rp: 76, ra: 12, re: 64, wp: 138, wa: -22, lp: 74, la: 26, le: 78, c2: 1, hy: 0, twist: 4, yaw: 10, lfz: 30, rfz: -30, brow: -0.8, eyes: 0.85, c3: 0.4 }, 'outBack'],
    [18, { pz: -10, lean: -11, crouch: 28, wp: 134, c3: 1 }, 'outQuad'],
    [30, { pz: -4, lean: -8, c3: 0.6 }, 'inOutQuad'],
    [44, READY, 'inOutCubic'],
  ]),
  keyed('hit', 'Hit reaction', 'reaction', 26, { impact: 4 }, [
    [0, REST], [4, { pz: -20, lean: -16, hp: -13, hy: -12, eyes: 0.3, brow: 0.8, mouth: 0.5, crouch: 14, lp: 40, la: 30, le: 40, rp: 30, re: 60, roll: 6, lfy: 6 }, 'outQuart'],
    [10, { pz: -26, lean: -12, hp: -9, crouch: 22, eyes: 0.6 }, 'outQuad'], [26, REST, 'inOutCubic'],
  ]),
  mk('injured', 'Injured — leaning on the trident', 'reaction', 96, true, {}, (t) => {
    const p = loopPhase(t, 96), b = sin(p * TAU);
    return { ...REST, crouch: 26, lean: 19, pz: -6, hp: 14, hy: -6 + b * 3, roll: 5, py: b * 2.6, lp: 36 + b * 3, la: 12, le: 112, rp: 40, re: 50, wp: 176, wa: 4, eyes: 0.55, brow: 0.6, smile: -0.6, mouth: 0.15 + 0.1 * b, lfz: 18, rfz: -16, c1: 0.1 } as HPose;
  }),
  keyed('cast_tide', 'Ability — Tide Command', 'ability', 84, { anticipation: 12, contact: 30, release: 46 }, [
    [0, REST],
    [12, { crouch: 20, lean: 8, lp: 8, la: 46, le: 14, rp: 24, ra: 40, re: 36, wp: 170, wa: 24, hp: 6, brow: -0.4, c1: 0.6 }, 'inOutQuad'],
    [30, { crouch: -2, lean: -8, lp: 128, la: 66, le: 20, rp: 112, ra: 48, re: 22, wp: 128, wa: 42, hp: -8, eyes: 1.2, brow: 0.2, mouth: 0.3, c1: 1, c3: 1 }, 'outCubic'],
    [50, { lean: 6, lp: 82, la: 22, le: 22, rp: 74, ra: 36, re: 36, wp: 118, wa: 28, twist: -14, hy: 10, crouch: 8, c1: 1, c3: 0.7, lfz: 24 }, 'inOutCubic'],
    [84, REST, 'inOutCubic'],
  ]),
  keyed('barrier', 'Ability — Tidal Barrier', 'ability', 84, { anticipation: 18, contact: 28, release: 46 }, [
    [0, REST],
    [18, { crouch: 20, lean: -10, rp: 148, ra: 16, re: 32, wp: 170, lp: 140, la: 20, le: 36, c2: 1, hp: -8, brow: -0.8, mouth: 0.4, eyes: 1.15, c1: 0.9, lfz: 14, rfz: -16 }, 'outCubic'],
    [28, { crouch: 58, lean: 22, pz: 20, rp: 66, ra: 4, re: 14, wp: 14, lp: 68, la: 14, le: 24, hp: 10, mouth: 0.7, lfz: 40, rfz: -34, c1: 1, c3: 1 }, 'inCubic'],
    [46, { crouch: 56, lean: 18, pz: 22, c3: 1, c1: 1, hp: 8 }, 'outQuad'],
    [84, REST, 'inOutCubic'],
  ]),
  keyed('spear_strike', 'Ability — Leviathan Lance', 'ability', 80, { anticipation: 16, contact: 28, release: 30 }, [
    [0, READY],
    [16, { crouch: 40, lean: -4, pz: -24, twist: 42, yaw: 30, rp: 34, ra: 22, re: 100, wp: 92, wa: 6, lp: 36, la: 40, le: 80, c2: 0.4, lfz: 30, rfz: -50, hy: -30, brow: -1, eyes: 1.15, c1: 1, c3: 1 }, 'inOutQuad'],
    [28, { crouch: 44, lean: 24, pz: 66, twist: -16, yaw: 10, rp: 90, ra: 4, re: 4, wp: 88, wa: 0, lp: 40, le: 70, c2: 0.6, lfz: 84, rfz: -40, hp: 10, mouth: 0.7, c1: 1, c3: 1 }, 'outQuint'],
    [40, { pz: 70, c3: 0.5, mouth: 0.4 }, 'outQuad'],
    [80, READY, 'inOutCubic'],
  ]),
  mk('victory', 'Victory — trident to the sky', 'emote', 100, true, {}, (t) => {
    const p = loopPhase(t, 100), b = sin(p * TAU);
    return { ...REST, py: b * 1.6, lean: -4, hp: -9, rp: 150 + b * 2, ra: 22, re: 24, wp: 178, wa: 4, lp: 42, la: 18, le: 120, eyes: 0.9, smile: 0.8, brow: -0.1, c1: 0.9, c3: 0.7 + 0.2 * b, hy: sin(p * TAU * 0.5) * 6 } as HPose;
  }),
  keyed('defeat', 'Defeat — the tide recedes', 'emote', 80, { kneel: 30 }, [
    [0, REST],
    [14, { crouch: 30, lean: 10, hp: 10, rp: 30, re: 60, wp: 170, eyes: 0.6, brow: 0.7, smile: -0.5 }, 'outQuad'],
    [34, { crouch: 128, lean: 26, pz: 18, lfz: 64, rfz: -66, rfy: 84, rfp: 78, lfp: 0, hp: 20, hy: -8, lp: 24, le: 80, rp: 20, re: 40, wp: 150, wa: 10, eyes: 0.25, brow: 0.9, smile: -0.7, c1: 0 }, 'inOutCubic'],
    [60, { crouch: 134, lean: 30, hp: 28, wp: 120, rp: 8, re: 24, c1: 0 }, 'inOutQuad'],
    [80, { crouch: 134, lean: 30, hp: 30, wp: 110, eyes: 0.15 }, 'outQuad'],
  ]),
];

export const CLIPS: ClipLib<HPose> = Object.fromEntries(clips.map((c) => [c.id, c]));

export const EXPRESSIONS: ExprTable<HPose> = {
  neutral: {},
  angry: { brow: -0.9, eyes: 0.8, mouth: 0.2, smile: -0.4, c1: 0.8 },
  fearful: { brow: 0.95, eyes: 1.3, mouth: 0.4, smile: -0.3, hp: -4 },
  confident: { brow: -0.25, eyes: 0.9, smile: 0.55, hp: -4, c1: 0.5 },
  surprised: { brow: 1, eyes: 1.4, mouth: 0.55, hp: -5 },
  exhausted: { brow: 0.35, eyes: 0.5, mouth: 0.25, smile: -0.35, hp: 10, c1: 0 },
  injured: { brow: 0.6, eyes: 0.55, mouth: 0.15, smile: -0.6, hr: 6, c1: 0 },
  tempest: { brow: -0.7, eyes: 1.15, mouth: 0.1, smile: -0.1, c1: 1 },
};

export const ABILITIES: AbilityDef[] = [
  { id: 'tide-command', label: 'Water Manipulation — Tide Command', clip: 'cast_tide', frames: 84, contact: 30, loreStatus: 'proposed', params: { streams: 5, reach: 420 }, description: 'Poseidon draws living streams of sea-water from the air and orbits them around his arms before hurling them at a target.' },
  { id: 'tidal-barrier', label: 'Tidal Barrier', clip: 'barrier', frames: 84, contact: 28, loreStatus: 'proposed', params: { height: 380, width: 360 }, description: 'He drives the trident into the ground and a curling wall of water rises to shield allies from every direction of attack.' },
  { id: 'leviathan-lance', label: 'Oceanic Spear Strike — Leviathan Lance', clip: 'spear_strike', frames: 80, contact: 28, loreStatus: 'proposed', params: { range: 640 }, description: 'A lunging thrust releases a spiralling lance of compressed seawater that pierces through its target with a shock-ring.' },
];
