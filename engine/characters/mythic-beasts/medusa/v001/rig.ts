// MEDUSA v001 — original serpent-haired sorceress. Lamia rig: humanoid upper body on a spline-driven serpent tail (no legs).
import { baseRest, Prop } from '../../core/solver';
import type { Pose } from '../../core/pose';

export const PROP: Prop = { hipH: 92, hipW: 12, spine: 46, chestH: 32, shW: 23, shH: 24, neck: 18, headR: 24, thigh: 0, calf: 0, mt: 0, mtA: 0, toe: 0, upper: 54, fore: 54, hand: 17, legs: false };
export const PAL = {
  skin: '#b3b684', skinDk: '#6f7a4f', scale: '#2f7a5c', scaleDk: '#1b4a3a', belly: '#dccd8c', gold: '#e2b24a', goldDk: '#8b6320', lapis: '#2c4aa6', lapisDk: '#16255a',
  linen: '#ece3cb', crimson: '#8f2036', lip: '#a3283f', eye: '#d7ff4e', bronze: '#c08a3e', stone: '#9a9a96',
  snakes: ['#3f9a5e', '#2d7b6d', '#7ea443', '#2a8a86', '#9aa83a', '#4f8f3e'],
};
export const REST: Pose = {
  ...baseRest(PROP),
  py: 0, bend: -2, nk: 2, hp: -2,
  lhx: 10, lhy: -60, lhz: 36, rhx: 12, rhy: -56, rhz: 36,
  wp: 18, wr: 0, wl: 0.72, sl: 14, tsw: 0, tlift: 0, tfw: 0, sn: 0.35, sx: 0, gz: 0, ear: 0,
  eye: 1, brow: 0, mouth: 0, smile: 0.1,
};
export const EXPRESSIONS: Record<string, Pose> = {
  neutral: { eye: 1, brow: 0.05, mouth: 0, smile: 0.1, snarl: 0, sn: 0.35, gz: 0 },
  angry: { eye: 0.82, brow: -1, mouth: 0.25, smile: -0.5, snarl: 1, sn: 1, gz: 0.4 },
  fearful: { eye: 1.35, brow: 1, mouth: 0.3, smile: -0.4, snarl: 0, sn: 0.9, gz: 0 },
  confident: { eye: 0.85, brow: -0.3, mouth: 0, smile: 0.9, snarl: 0, sn: 0.25, gz: 0.2 },
  surprised: { eye: 1.45, brow: 0.8, mouth: 0.5, smile: 0, snarl: 0, sn: 0.8, gz: 0 },
  exhausted: { eye: 0.4, brow: 0.45, mouth: 0.15, smile: -0.2, snarl: 0, sn: 0.05, gz: 0 },
  injured: { eye: 0.6, brow: 0.6, mouth: 0.25, smile: -0.6, snarl: 0.3, sn: 0.7, gz: 0 },
  petrify: { eye: 0.95, brow: -0.7, mouth: 0.05, smile: 0.25, snarl: 0, sn: 0.9, gz: 1 },
};
