// Combat animation library: authored key-pose clips with anticipation / strike / follow-through / recovery.
// All strikes expose their contact frame so cameras, VFX, hit-stop and audio can lock to the same moment.
import { Pose, REST, poseKeys, withPose } from '../rig/skeleton';
import { idle } from './locomotion';
import { Vec } from '../core/math';

const GUARD: Partial<Pose> = {
  x: 8, y: 30, torso: 10, chest: 4, head: -4, lSh: 42, lEl: 78, rSh: 38, rEl: 72, lFx: -62, rFx: 56, lFy: 0, rFy: 0, prop: -35, eyes: 1.1, brow: -0.5, mouth: 0.05,
};
export const guard = (t: number): Pose => {
  const b = Math.sin(t * 0.12);
  return withPose({ ...GUARD, y: 30 + b * 2, torso: 10 + b * 0.8, rSh: 38 + b * 3, x: 8 + Math.sin(t * 0.06) * 3 });
};

export interface ClipInfo {
  pose: (t: number) => Pose;
  duration: number;
  /** local frame where the weapon connects */
  contact?: number;
}

const strikeKeys = (t: number) =>
  poseKeys(t, [
    [0, GUARD],
    // anticipation: coil back, raise the weapon overhead
    [12, { x: -10, y: 42, torso: -10, chest: -10, head: -8, rSh: 150, rEl: 55, lSh: 110, lEl: 60, lFx: -80, rFx: 40, prop: -20, eyes: 1.2, brow: -1, mouth: 0.3 }, 'outCubic'],
    // action: explosive step and downward sweep
    [18, { x: 44, y: 50, torso: 26, chest: 6, head: 2, rSh: 112, rEl: 16, lSh: 96, lEl: 26, lFx: -96, rFx: 112, prop: 0, mouth: 0.8 }, 'inCubic'],
    // contact + follow-through overshoot
    [22, { x: 54, y: 54, torso: 30, chest: 8, rSh: 84, rEl: 8, lSh: 80, lEl: 14, rFx: 122, prop: 6, mouth: 0.6 }, 'outBack'],
    [38, { x: 50, y: 52, torso: 28, rSh: 70, rEl: 12, prop: 20, mouth: 0.3 }, 'linear'],
    // recovery
    [64, GUARD, 'inOutCubic'],
  ]);
export const strike: ClipInfo = { pose: strikeKeys, duration: 64, contact: 20 };

const thrustKeys = (t: number) =>
  poseKeys(t, [
    [0, GUARD],
    [10, { x: -6, y: 40, torso: -6, rSh: 20, rEl: 100, lSh: 30, lEl: 90, lFx: -80, rFx: 30, prop: -86, brow: -1 }, 'outCubic'],
    [15, { x: 44, y: 56, torso: 32, chest: 6, rSh: 84, rEl: 6, lSh: 80, lEl: 14, lFx: -92, rFx: 112, prop: -86 + 90, mouth: 0.8 }, 'inCubic'],
    [34, { x: 52, y: 58, torso: 36, rSh: 88, rEl: 4, prop: 5 }, 'linear'],
    [58, GUARD, 'inOutCubic'],
  ]);
export const thrust: ClipInfo = { pose: thrustKeys, duration: 58, contact: 15 };

export const block: ClipInfo = {
  duration: 40,
  contact: 6,
  pose: (t) =>
    poseKeys(t, [
      [0, GUARD],
      [5, { x: -16, y: 44, torso: 2, chest: -6, head: -2, rSh: 100, rEl: 50, lSh: 96, lEl: 60, prop: -60, lFx: -78, rFx: 50, eyes: 1.0, brow: -1, mouth: 0.4 }, 'outExpo'],
      [18, { x: -22, y: 46, rSh: 98, rEl: 56, prop: -58 }, 'linear'],
      [40, GUARD, 'inOutCubic'],
    ]),
};
export const dodge: ClipInfo = {
  duration: 34,
  pose: (t) =>
    poseKeys(t, [
      [0, GUARD],
      [8, { x: -40, y: 86, torso: -4, chest: -14, head: -12, lSh: 60, rSh: 70, lFx: -70, rFx: 90, lFy: 0, rFy: 0, eyes: 1.4, brow: 0.6, mouth: 0.4 }, 'outExpo'],
      [18, { x: -44, y: 90 }, 'linear'],
      [34, GUARD, 'inOutCubic'],
    ]),
};
export const hitReact: ClipInfo = {
  duration: 50,
  contact: 3,
  pose: (t) =>
    poseKeys(t, [
      [0, GUARD],
      [3, { x: -34, y: 24, torso: -22, chest: -16, head: -24, rSh: 70, rEl: 40, lSh: 90, lEl: 30, lFx: -70, rFx: 80, lFy: 0, rFy: 12, eyes: 0.4, brow: 1, mouth: 0.9 }, 'outExpo'],
      [14, { x: -56, y: 34, torso: -12, chest: -8, head: -12, eyes: 0.8, mouth: 0.5 }, 'outCubic'],
      [50, GUARD, 'inOutCubic'],
    ]),
};
/** Hands thrust forward, channelling energy: used to summon wards / lightning. */
export const cast: ClipInfo = {
  duration: 90,
  contact: 40,
  pose: (t) =>
    poseKeys(t, [
      [0, { ...GUARD, y: 20, torso: 4 }],
      [20, { x: -6, y: 28, torso: -6, chest: -6, head: -10, rSh: 150, rEl: 20, lSh: 100, lEl: 70, prop: -10, lFx: -50, rFx: 44, eyes: 1.2, brow: -0.6, mouth: 0.2 }, 'outCubic'],
      [40, { x: 6, y: 34, torso: 10, chest: 4, head: -4, rSh: 96, rEl: 6, lSh: 92, lEl: 10, prop: -3, lFx: -64, rFx: 60, mouth: 0.7 }, 'outBack'],
      [90, { x: 8, y: 34, torso: 10, rSh: 94, lSh: 90, mouth: 0.5 }, 'linear'],
    ]),
};
export const victory = (t: number): Pose =>
  poseKeys(t, [
    [0, GUARD],
    [24, { x: 0, y: 10, torso: 0, chest: 0, head: 6, rSh: 8, rEl: 20, lSh: 10, lEl: 24, prop: 0, lFx: -20, rFx: 20, brow: 0, mouth: 0 }, 'inOutCubic'],
    [90, idle(0), 'inOutCubic'],
  ]);
export const kneel = (t: number): Pose =>
  poseKeys(t, [
    [0, GUARD],
    [18, { x: 20, y: 96, torso: 30, head: 18, lSh: 40, rSh: 24, lEl: 60, rEl: 50, lFx: -80, lFy: 0, rFx: 60, rFy: 0, prop: -5, eyes: 0.5, brow: 0.5 }, 'outBack'],
  ]);

export const COMBAT_CLIPS = { guard, strike, thrust, block, dodge, hitReact, cast, victory, kneel };

/** Hit-stop: freeze `hold` frames at each contact (returns remapped local frame). */
export function hitStop(frame: number, contacts: { f: number; hold: number }[]): number {
  let skipped = 0;
  for (const c of contacts) {
    if (frame > c.f + c.hold) skipped += c.hold;
    else if (frame > c.f) skipped += frame - c.f;
  }
  return frame - skipped;
}
export const _c = { REST } as unknown as Vec;
