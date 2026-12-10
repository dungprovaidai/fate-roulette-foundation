// Humanoid skeleton: pose model, two-bone IK legs (guaranteed foot planting), forward kinematics.
// Rig space: origin at the character's ground contact, +x = facing direction, y down.
import { DEG, EaseFn, Vec, clamp, ease, lerp, polar } from '../core/math';

export interface Pose {
  x: number; // pelvis x offset
  y: number; // pelvis y offset from rest (+ down)
  torso: number; // lean forward (deg)
  chest: number; // extra curve of the upper torso (deg)
  head: number; // head tilt relative to torso (deg, + chin down)
  lSh: number; lEl: number; rSh: number; rEl: number; // arm: shoulder from down (+forward), elbow flex
  lFx: number; lFy: number; rFx: number; rFy: number; // ankle targets: x in rig space, y = height above ground
  lAnk: number; rAnk: number; // foot pitch (deg, + toes down)
  prop: number; // prop rotation relative to forearm
  eyes: number; // 0 closed .. 1 open (1.3 wide)
  brow: number; // -1 angry .. +1 afraid/raised
  mouth: number; // 0 closed .. 1 open
  v: number; // ground speed in rig px/frame (drives cloth drag + parallax)
}
export const REST: Pose = {
  x: 0, y: 0, torso: 0, chest: 0, head: 0,
  lSh: 6, lEl: 14, rSh: -4, rEl: 14,
  lFx: -16, lFy: 0, rFx: 16, rFy: 0, lAnk: 0, rAnk: 0,
  prop: 0, eyes: 1, brow: 0, mouth: 0, v: 0,
};
export const DIMS = { thigh: 84, shin: 82, foot: 40, torso: 120, neck: 12, head: 33, upper: 60, fore: 56, hand: 11, ankleH: 13 };
export const REST_PELVIS_Y = -(DIMS.thigh + DIMS.shin + DIMS.ankleH) * 0.985;

export type PoseFn = (t: number) => Pose;
export const poseKeysOf = Object.keys(REST) as (keyof Pose)[];

export function blendPose(a: Pose, b: Pose, w: number): Pose {
  const o = { ...a };
  for (const k of poseKeysOf) o[k] = lerp(a[k], b[k], w);
  return o;
}
export const withPose = (p: Partial<Pose>, base: Pose = REST): Pose => ({ ...base, ...p });

export type PoseKey = [number, Partial<Pose>, (EaseFn | keyof typeof ease)?];
/** Keyframed pose animation: each key inherits missing fields from the previous key. */
export function poseKeys(t: number, keys: PoseKey[], base: Pose = REST): Pose {
  const full: Pose[] = [];
  let prev = base;
  for (const k of keys) {
    prev = { ...prev, ...k[1] };
    full.push(prev);
  }
  if (t <= keys[0][0]) return full[0];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const e = keys[i][2];
      const fn: EaseFn = typeof e === 'function' ? e : e ? ease[e] : ease.inOutCubic;
      return blendPose(full[i - 1], full[i], fn(clamp((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))));
    }
  }
  return full[full.length - 1];
}

/** Two-bone IK. Returns thigh angle (from down, + forward) and knee flex; knee bends forward. */
export function legIK(hip: Vec, ankle: Vec, l1: number, l2: number) {
  const dx = ankle.x - hip.x;
  const dy = ankle.y - hip.y;
  const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const phi = Math.atan2(dx, dy) / DEG;
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) / DEG;
  const b = Math.acos(clamp((l2 * l2 + d * d - l1 * l1) / (2 * l2 * d), -1, 1)) / DEG;
  return { thigh: phi + a, shin: phi - b };
}

export interface Limb { a: Vec; b: Vec; c: Vec }
export interface Skeleton {
  pelvis: Vec; spine: Vec; shoulder: Vec; neck: Vec; head: Vec; headAngle: number; torsoAngle: number; upperAngle: number;
  lArm: Limb; rArm: Limb; lLeg: Limb; rLeg: Limb;
  lToe: Vec; rToe: Vec; lFootAngle: number; rFootAngle: number;
  rArmAngle: number; lArmAngle: number;
  propBase: Vec; propAngle: number;
}
const dir = (angDeg: number, len: number): Vec => ({ x: Math.sin(angDeg * DEG) * len, y: Math.cos(angDeg * DEG) * len });
const up = (angDeg: number, len: number): Vec => ({ x: Math.sin(angDeg * DEG) * len, y: -Math.cos(angDeg * DEG) * len });
const addV = (p: Vec, q: Vec): Vec => ({ x: p.x + q.x, y: p.y + q.y });

export function computeSkeleton(p: Pose): Skeleton {
  const D = DIMS;
  const pelvis = { x: p.x, y: REST_PELVIS_Y + p.y };
  const spine = addV(pelvis, up(p.torso, D.torso * 0.5));
  const upperAngle = p.torso + p.chest;
  const shoulder = addV(spine, up(upperAngle, D.torso * 0.48));
  const neck = addV(shoulder, up(upperAngle + p.head * 0.3, D.neck));
  const headAngle = upperAngle + p.head;
  const head = addV(neck, up(headAngle, D.head * 0.95));
  const leg = (fx: number, fy: number) => {
    const ankle = { x: fx, y: -D.ankleH - fy };
    const { thigh, shin } = legIK(pelvis, ankle, D.thigh, D.shin);
    const knee = addV(pelvis, dir(thigh, D.thigh));
    const an = addV(knee, dir(shin, D.shin));
    return { limb: { a: pelvis, b: knee, c: an }, shin };
  };
  const arm = (sh: number, el: number): Limb & { fore: number } => {
    const e = addV(shoulder, dir(sh, D.upper));
    const fore = sh + el;
    const w = addV(e, dir(fore, D.fore));
    return { a: shoulder, b: e, c: w, fore };
  };
  const L = leg(p.lFx, p.lFy);
  const R = leg(p.rFx, p.rFy);
  const la = arm(p.lSh, p.lEl);
  const ra = arm(p.rSh, p.rEl);
  const toe = (an: Vec, pitch: number) => ({ x: an.x + Math.cos(pitch * DEG) * D.foot, y: an.y + Math.sin(pitch * DEG) * D.foot });
  return {
    pelvis, spine, shoulder, neck, head, headAngle, torsoAngle: p.torso, upperAngle,
    lArm: la, rArm: ra, lLeg: L.limb, rLeg: R.limb,
    lToe: toe(L.limb.c, p.lAnk), rToe: toe(R.limb.c, p.rAnk), lFootAngle: p.lAnk, rFootAngle: p.rAnk,
    lArmAngle: la.fore, rArmAngle: ra.fore,
    propBase: addV(ra.c, dir(ra.fore, D.hand * 0.6)), propAngle: ra.fore + p.prop,
  };
}
/** world position (rig space) of a point `len` along the prop axis. */
export const propPoint = (s: Skeleton, len: number): Vec => addV(s.propBase, dir(s.propAngle, len));
export const _pl = polar;
