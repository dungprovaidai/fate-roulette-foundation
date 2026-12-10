import { add, clamp, dot, len, mul, norm, rot, sub, type V3 } from '../core/math';
import type { J, Pose, Proportions, Rig } from '../core/types';

export const CAM_PITCH = 0.17;

/** Two-bone IK in 3D. Returns mid joint and (possibly clamped) end effector. */
export function ik2(a: V3, t: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } {
  const d = sub(t, a);
  let L = len(d);
  const dir = norm(d);
  L = clamp(L, Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.9995);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let pp = sub(pole, mul(dir, dot(pole, dir)));
  if (len(pp) < 1e-4) pp = [0, 0, 1];
  pp = norm(pp);
  return { mid: add(a, add(mul(dir, x), mul(pp, h))), end: add(a, mul(dir, L)) };
}

/**
 * Solve the humanoid skeleton. Local frame: x = character left, y = up, z = forward. Origin on ground below root.
 * `viewYaw` rotates the model for the camera (0 = facing camera, +90 = facing screen right).
 */
export function solveRig(P: Proportions, pose: Pose, viewYaw: number): Rig {
  const yaw = viewYaw + pose.bodyYaw;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  // slight camera pitch gives depth cue (nearer = lower on screen) so feet/torso read as volumes from every angle
  const cp = Math.cos(CAM_PITCH), sp = Math.sin(CAM_PITCH);
  const proj = (p: V3): J => {
    const d = -p[0] * sy + p[2] * cy;
    return { p, x: p[0] * cy + p[2] * sy, y: -p[1] * cp + d * sp, d };
  };
  const legLen = P.th + P.sh;

  const yawPelvis = pose.pelvisYaw;
  const yawChest = pose.pelvisYaw + pose.chestYaw;
  const yawHead = yawChest + pose.headYaw;
  const pelvisF = (v: V3) => rot(v, yawPelvis, 0, pose.roll * 0.6);
  const lowerF = (v: V3) => rot(v, yawPelvis + pose.chestYaw * 0.4, pose.lean * 0.35, pose.roll * 0.8);
  const chestF = (v: V3) => rot(v, yawChest, pose.lean + pose.chestLean, pose.roll);
  const headF = (v: V3) =>
    rot(v, yawHead, (pose.lean + pose.chestLean) * 0.38 + pose.headPitch, pose.roll * 0.5 + pose.headRoll);

  // ---- legs: foot targets (relative to ground origin) --------------------
  const sides = [1, -1] as const; // +1 = left, -1 = right
  const names = { 1: 'L', [-1]: 'R' } as const;
  const hipOff: Record<number, V3> = {};
  const ankleT: Record<number, V3> = {};
  let pelvisY = legLen + P.ankle - pose.crouch + pose.air - legLen * 0.012;
  for (const s of sides) {
    const n = names[s];
    const fx = (pose as any)[n.toLowerCase() + 'fx'] as number;
    const fz = (pose as any)[n.toLowerCase() + 'fz'] as number;
    const fl = (pose as any)[n.toLowerCase() + 'fl'] as number;
    hipOff[s] = pelvisF([s * P.hipW, 0, 0]);
    ankleT[s] = [s * (P.hipW * 0.92 + fx) + pose.tx * 0, fl + pose.air + P.ankle, fz];
    const hx = pose.rx + hipOff[s][0], hz = pose.rz + hipOff[s][2];
    const hd = Math.hypot(ankleT[s][0] - hx, ankleT[s][2] - hz);
    const maxV = Math.sqrt(Math.max(0.0001, Math.pow(legLen * 0.997, 2) - hd * hd));
    pelvisY = Math.min(pelvisY, ankleT[s][1] + maxV - hipOff[s][1]);
  }
  const pelvis: V3 = [pose.rx, pelvisY, pose.rz];

  // ---- spine ---------------------------------------------------------------
  const waist = add(pelvis, lowerF([0, P.torso * 0.45, 0]));
  const neckBase = add(waist, chestF([0, P.torso * 0.55, 0]));
  const headC = add(neckBase, headF([0, P.neck + P.headR * 0.92, P.headR * 0.12]));
  const chestC = add(waist, chestF([0, P.torso * 0.28, 0]));

  const j: Record<string, J> = {};
  const set = (k: string, p: V3) => { j[k] = proj(p); };
  set('pelvis', pelvis); set('waist', waist); set('chest', chestC); set('neck', neckBase); set('head', headC);
  set('headTop', add(headC, headF([0, P.headR * P.head.ay, 0])));
  set('root', [0, 0, 0]);

  // ---- legs IK -----------------------------------------------------------
  const grounded = { L: false, R: false };
  for (const s of sides) {
    const n = names[s];
    const hip = add(pelvis, hipOff[s]);
    const { mid, end } = ik2(hip, ankleT[s], P.th, P.sh, [s * 0.1, 0, 1]);
    const fyaw = (pose as any)[n.toLowerCase() + 'fy'] as number;
    const fp = (pose as any)[n.toLowerCase() + 'fp'] as number;
    const fr = (v: V3) => rot(v, s * fyaw, -fp, 0); // toe-out = turn away from centre line
    const toe = add(end, fr([0, -P.ankle, P.foot * 0.78]));
    const heel = add(end, fr([0, -P.ankle, -P.foot * 0.24]));
    const ball = add(end, fr([0, -P.ankle * 0.7, P.foot * 0.45]));
    set('hip' + n, hip); set('knee' + n, mid); set('ankle' + n, end);
    set('toe' + n, toe); set('heel' + n, heel); set('ball' + n, ball);
    const lowest = Math.min(toe[1], heel[1]);
    grounded[n] = lowest < 0.8;
  }

  // ---- arms ----------------------------------------------------------------
  const armLen = P.ua + P.fa;
  const wp = pose.wp, wy = pose.wy;
  const wdir = chestF(norm([Math.sin(wy) * Math.cos(wp), Math.sin(wp), Math.cos(wy) * Math.cos(wp)]));
  const wr: Record<string, V3> = {};
  for (const s of [-1, 1] as const) {
    // right first so that two-hand grip can follow weapon
    const n = names[s];
    const lc = n.toLowerCase();
    const shoulder = add(neckBase, chestF([s * P.shoulderW, -P.torso * 0.075, 0]));
    set('shoulder' + n, shoulder);
    const ox = (pose as any)[lc + 'hx'] as number, oy = (pose as any)[lc + 'hy'] as number, oz = (pose as any)[lc + 'hz'] as number;
    let target = add(shoulder, chestF([s * ox * armLen, oy * armLen, oz * armLen]));
    if (n === 'L' && pose.ltw > 0 && wr.R) {
      const grip = add(wr.R, mul(wdir, P.foreGrip));
      target = [target[0] + (grip[0] - target[0]) * pose.ltw, target[1] + (grip[1] - target[1]) * pose.ltw, target[2] + (grip[2] - target[2]) * pose.ltw];
    }
    const pole = chestF([s * 0.7, -0.75, -0.45 - 0.35 * Math.max(0, oz)]);
    const { mid, end } = ik2(shoulder, target, P.ua, P.fa, pole);
    const fdir = norm(sub(end, mid));
    const palm = add(end, mul(fdir, P.hand * 0.5));
    const tip = add(end, mul(fdir, P.hand));
    set('elbow' + n, mid); set('wrist' + n, end); set('palm' + n, palm); set('tip' + n, tip);
    wr[n] = palm;
  }

  // misc anchors
  set('back', add(neckBase, chestF([0, -P.torso * 0.25, -P.chest[1] * 1.1])));
  set('chestFront', add(chestC, chestF([0, 0, P.chest[1] * 1.1])));
  set('groundL', [j.heelL.p[0], 0, j.heelL.p[2]]);
  set('groundR', [j.heelR.p[0], 0, j.heelR.p[2]]);
  set('groundMid', [pose.rx, 0, pose.rz]);

  return {
    P, pose, yaw, cy, sy, j, proj,
    fr: { pelvis: pelvisF, lower: lowerF, chest: chestF, head: headF },
    yawChest, yawHead, yawPelvis, wdir, wdirS: { x: wdir[0] * cy + wdir[2] * sy, y: -wdir[1] }, grounded,
  };
}
