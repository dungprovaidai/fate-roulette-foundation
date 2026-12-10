// WEREWOLF v001 — silver-gray guardian lycan. Digitigrade legs, bipedal + quadrupedal locomotion.
import { baseRest, Prop } from '../../core/solver';
import type { Pose } from '../../core/pose';

export const PROP: Prop = {
  hipH: 112, hipW: 20, spine: 58, chestH: 40, shW: 34, shH: 30, neck: 18, headR: 25,
  thigh: 58, calf: 60, mt: 40, mtA: 62, toe: 24, upper: 62, fore: 66, hand: 22, legs: true, tailN: 7, tailL: 18, tailBase: [-14, -2, 0],
};
export const PAL = {
  fur: '#9aa4b0', furDk: '#5b6573', furLt: '#d3dae0', belly: '#c4ccd4', muzzle: '#b5bdc6', nose: '#15171d', claw: '#ece6d6', amber: '#ffb52e',
  cloth: '#352f32', clothDk: '#1f1b1e', silver: '#dfe7ee', silverDk: '#8e9aa8', gum: '#6b2430', wound: '#c0364a', moon: '#bfe3ff',
};
export const REST: Pose = {
  ...baseRest(PROP),
  bend: 20, nk: 12, hp: -12, py: -6, ppitch: 4,
  lhx: 8, lhy: -88, lhz: 42, rhx: 8, rhy: -88, rhz: 42,
  lfx: 12, lfy: 5, lfz: 26, rfx: -10, rfy: 5, rfz: 26,
  wp: 10, wl: 1, tp: -38, tc: 6, tw: 5, ts: 0.1,
  ear: 0.3, brow: 0.1, mouth: 0.05, eye: 1, fur: 0,
};
export const EXPRESSIONS: Record<string, Pose> = {
  neutral: { eye: 1, brow: 0.1, mouth: 0.05, snarl: 0, ear: 0.3, hp: -12 },
  angry: { eye: 0.8, brow: -1, mouth: 0.4, snarl: 1, ear: -0.8, hp: -2 },
  fearful: { eye: 1.35, brow: 1, mouth: 0.15, snarl: 0, ear: -1, hp: -18 },
  confident: { eye: 0.85, brow: -0.3, mouth: 0.12, snarl: 0.2, ear: 0.7, hp: -20, smile: 0.5 },
  surprised: { eye: 1.45, brow: 0.7, mouth: 0.3, snarl: 0, ear: 1, hp: -22 },
  exhausted: { eye: 0.4, brow: 0.4, mouth: 0.35, snarl: 0, ear: -0.5, hp: 8 },
  injured: { eye: 0.6, brow: 0.6, mouth: 0.3, snarl: 0.4, ear: -0.7, hp: 4 },
  howl: { eye: 0.5, brow: 0.5, mouth: 0.9, snarl: 0.2, ear: 0.5, hp: -44 },
};
