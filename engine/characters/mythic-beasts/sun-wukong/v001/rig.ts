// SUN WUKONG v001 — original Journey-to-the-West-inspired Monkey King. Primate rig: long tail, long arms, short legs.
import { baseRest, Prop } from '../../core/solver';
import type { Pose } from '../../core/pose';

export const PROP: Prop = {
  hipH: 66, hipW: 11, spine: 36, chestH: 25, shW: 19, shH: 19, neck: 9, headR: 19,
  thigh: 38, calf: 40, mt: 18, mtA: 24, toe: 14, upper: 44, fore: 46, hand: 14, legs: true, tailN: 10, tailL: 16, tailBase: [-8, -2, 0],
};
export const PAL = {
  fur: '#c68b3c', furLt: '#efc067', furDk: '#7b491d', face: '#eaa88c', faceDk: '#c9806b', gold: '#f1c443', goldDk: '#a2701a', red: '#c32730', redDk: '#6f1220',
  teal: '#1c8c88', tealDk: '#0e4c52', staff: '#b81f28', cloud: '#f8f3e6', cloudSh: '#b9c7e6', jade: '#3fd6a0', lacquer: '#4a1a14',
};
export const REST: Pose = {
  ...baseRest(PROP),
  bend: 14, nk: 8, hp: -8, py: -5,
  lhx: 8, lhy: -66, lhz: 26, rhx: 10, rhy: -60, rhz: 26,
  lfx: 10, lfy: 5, lfz: 20, rfx: -8, rfy: 5, rfz: 20, lfp: 0,
  wp: 8, wl: 1, tp: 28, tc: 4, tw: 12, ts: 0.12, ear: 0, brow: 0, mouth: 0.05, smile: 0.5, eye: 1, cl: 0.4, rib: 0, cloud: 0,
};
export const EXPRESSIONS: Record<string, Pose> = {
  neutral: { eye: 1, brow: 0, mouth: 0.05, smile: 0.5, ear: 0, snarl: 0 },
  angry: { eye: 0.85, brow: -1, mouth: 0.4, smile: -0.5, snarl: 1, ear: -0.6 },
  fearful: { eye: 1.35, brow: 1, mouth: 0.3, smile: -0.7, ear: -1 },
  confident: { eye: 0.85, brow: -0.35, mouth: 0.15, smile: 1, ear: 0.5 },
  surprised: { eye: 1.5, brow: 0.9, mouth: 0.5, smile: 0, ear: 1 },
  exhausted: { eye: 0.4, brow: 0.5, mouth: 0.25, smile: -0.2, ear: -0.5 },
  injured: { eye: 0.6, brow: 0.6, mouth: 0.3, smile: -0.7, ear: -0.7, snarl: 0.3 },
  mischief: { eye: 0.75, brow: -0.55, mouth: 0.12, smile: 1.2, ear: 0.8 },
};
