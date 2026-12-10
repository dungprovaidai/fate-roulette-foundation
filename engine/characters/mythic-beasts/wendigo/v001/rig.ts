// WENDIGO v001 — proportions, rest pose, expression set. Original supernatural wilderness hunger-spirit design.
import { baseRest, Prop } from '../../core/solver';
import type { Pose } from '../../core/pose';

export const PROP: Prop = {
  hipH: 152, hipW: 15, spine: 64, chestH: 46, shW: 24, shH: 36, neck: 36, headR: 27,
  thigh: 84, calf: 88, mt: 30, mtA: 30, toe: 24, upper: 94, fore: 100, hand: 24, legs: true,
};
export const PAL = {
  skin: '#7f8d9b', skinDk: '#4c5766', bone: '#d9ded6', boneDk: '#a7ada6', frost: '#e6f8ff', ice: '#9fe6ff', glow: '#7ee6ff',
  hair: '#26343a', cloth: '#3a3731', clothDk: '#23211d', gum: '#2a1620', claw: '#e8e4d2', wound: '#8a2f3f',
};
export const REST: Pose = {
  ...baseRest(PROP),
  bend: 14, nk: 20, hp: -12, py: -4, ppitch: 3,
  lhx: 14, lhy: -112, lhz: 30, rhx: 12, rhy: -112, rhz: 30, lsh: -2, rsh: -2,
  lfx: 10, lfy: 5, lfz: 24, rfx: -14, rfy: 5, rfz: 24, lfw: 8, rfw: -8,
  wp: 12, wr: 0, wy: 0, wl: 1, tw: 0,
  eye: 1, brow: 0.1, mouth: 0.05, pup: 1, wh: 0, frost: 0.8, cl: 0, sway: 0.4,
};
// face channels: eye (socket glow aperture), brow (-1 angry … +1 fearful), mouth (jaw), snarl (lip retraction), pup (glow size)
export const EXPRESSIONS: Record<string, Pose> = {
  neutral: { eye: 1, brow: 0.1, mouth: 0.05, snarl: 0, pup: 1, hp: -12 },
  angry: { eye: 0.85, brow: -1, mouth: 0.35, snarl: 1, pup: 1.25, hp: -4 },
  fearful: { eye: 1.35, brow: 1, mouth: 0.3, snarl: 0, pup: 0.55, hp: -16 },
  confident: { eye: 0.8, brow: -0.25, mouth: 0.14, snarl: 0.2, pup: 1.1, hp: -20 },
  surprised: { eye: 1.45, brow: 0.8, mouth: 0.55, snarl: 0, pup: 0.8, hp: -22 },
  exhausted: { eye: 0.38, brow: 0.35, mouth: 0.2, snarl: 0, pup: 0.6, hp: 6 },
  injured: { eye: 0.55, brow: 0.55, mouth: 0.4, snarl: 0.5, pup: 0.7, hp: 2 },
  hunger: { eye: 1.15, brow: -0.6, mouth: 0.8, snarl: 1, pup: 1.5, hp: -26 },
};
