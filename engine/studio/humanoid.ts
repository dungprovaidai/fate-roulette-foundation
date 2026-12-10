// Humanoid pose model, gait generator and 3D skeleton solver (IK legs/arms, weapon grip lock, saddle mount transform).
// Pose units: hand/foot targets are in LIMB LENGTHS so one authored clip reads correctly on every proportion set.
// "outward" values (hz, fz) are mirrored per side so symmetrical poses are authored once.
import { Ang, Frame, V, V3, add, clampN, frameOf, fp, ik2, mul, norm, rot, rotChain, sub, cross, dot } from './math3';
import { ease, EaseFn, clamp } from '../core/math';

export interface HPose {
  px: number; py: number; pz: number; // pelvis offset (leg lengths); py<0 crouches
  hipYaw: number; hipRoll: number; hipPitch: number; spin: number; // pelvis rotation, whole-body turn (deg)
  lean: number; side: number; twist: number; // chest vs pelvis: + leans forward / to the right / turns right
  hp: number; hy: number; hr: number; // head: + chin down / turn right / tilt right
  lhx: number; lhy: number; lhz: number; rhx: number; rhy: number; rhz: number; // wrist targets (arm lengths) in chest frame, from own shoulder
  lfx: number; lfy: number; lfz: number; rfx: number; rfy: number; rfz: number; // ankle targets (leg lengths): fwd, height, outward
  lfp: number; rfp: number; // foot pitch (+ toes down)
  wp: number; wy: number; wr: number; ws: number; // weapon pitch (+tip up) / yaw (+toward right) / roll / slide along grip (px)
  grip: number; wOut: number; // left hand locks to weapon 0..1; weapon extension / state 0..1
  eyes: number; brow: number; raise: number; mouth: number; smile: number; gx: number; gy: number; aux: number; // additive face deltas
  vel: number; // ground speed px/s (cloth drag)
  fade: number; // 0..1 extra animation flag channel (e.g. ability intensity); never drives geometry by itself
}
export const REST: HPose = {
  px: 0, py: 0, pz: 0, hipYaw: 0, hipRoll: 0, hipPitch: 0, spin: 0, lean: 0, side: 0, twist: 0, hp: 0, hy: 0, hr: 0,
  lhx: 0.06, lhy: -0.96, lhz: 0.12, rhx: 0.06, rhy: -0.96, rhz: 0.12,
  lfx: 0, lfy: 0, lfz: 0.1, rfx: 0, rfy: 0, rfz: 0.1, lfp: 0, rfp: 0,
  wp: 70, wy: 0, wr: 0, ws: 0, grip: 0, wOut: 1,
  eyes: 0, brow: 0, raise: 0, mouth: 0, smile: 0, gx: 0, gy: 0, aux: 0, vel: 0, fade: 0,
};
export const POSE_KEYS = Object.keys(REST) as (keyof HPose)[];
export const blendPose = (a: HPose, b: HPose, w: number): HPose => {
  const o = { ...a };
  for (const k of POSE_KEYS) o[k] = a[k] + (b[k] - a[k]) * w;
  return o;
};
export const addPose = (a: HPose, d: Partial<HPose>): HPose => ({ ...a, ...Object.fromEntries(Object.entries(d).map(([k, v]) => [k, (a as any)[k] + (v as number)])) } as HPose);

const E: Record<string, EaseFn> = {
  lin: ease.linear, io: ease.inOutCubic, in: ease.inCubic, out: ease.outCubic, snap: ease.outExpo, back: ease.outBack,
  sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t), in2: ease.inQuad, hit: ease.outQuint,
};
export type EaseKey = keyof typeof E;
export type K = [number, Partial<HPose>, EaseKey?];
/** Keyframed pose; each key inherits unspecified channels from the previous key. */
export function keys(t: number, ks: K[], base: HPose = REST): HPose {
  const full: HPose[] = [];
  let prev = base;
  for (const k of ks) { prev = { ...prev, ...k[1] }; full.push(prev); }
  if (t <= ks[0][0]) return full[0];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) {
      const fn = E[ks[i][2] ?? 'io'] ?? E.io;
      return blendPose(full[i - 1], full[i], fn(clamp((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]))));
    }
  }
  return full[full.length - 1];
}

// ---------------------------------------------------------------- gait generator (walk / run / stalk / limp)
export interface GaitOpts {
  stride: number; lift: number; duty: number; bob: number; arm: number; lean: number; sway: number; twist: number;
  run?: boolean; vel: number; crouch?: number; armLift?: number; footPitch?: number; width?: number; limp?: number;
}
const fr = (x: number) => x - Math.floor(x);
export function gait(ph: number, o: GaitOpts, extra: Partial<HPose> = {}, base: HPose = REST): HPose {
  const leg = (off: number) => {
    const u = fr(ph + off);
    if (u < o.duty) { const s = u / o.duty; return { x: o.stride * (1 - 2 * s), y: 0, p: 8 * Math.max(0, s - 0.7) / 0.3 * (o.footPitch ?? 1) }; }
    const s = (u - o.duty) / (1 - o.duty);
    const sm = s * s * (3 - 2 * s);
    return { x: -o.stride + 2 * o.stride * sm, y: o.lift * Math.sin(Math.PI * s), p: -26 * Math.sin(Math.PI * s) * (o.footPitch ?? 1) + 14 * s };
  };
  const L = leg(0), R = leg(0.5);
  const bobv = o.run ? 0.5 + 0.5 * Math.cos(4 * Math.PI * (ph - o.duty / 2)) : 0.5 - 0.5 * Math.cos(4 * Math.PI * (ph - o.duty / 2));
  const yaw = Math.sin(2 * Math.PI * ph) * o.sway;
  const limpDip = o.limp ? (0.5 - 0.5 * Math.cos(2 * Math.PI * ph)) * o.limp : 0;
  return {
    ...base, px: 0, py: -o.bob * bobv - (o.crouch ?? 0) - limpDip, pz: Math.sin(2 * Math.PI * ph) * 0.02,
    hipYaw: yaw, twist: -yaw * o.twist, lean: o.lean, side: Math.sin(2 * Math.PI * ph) * 1.5,
    lfx: L.x, lfy: L.y, rfx: R.x, rfy: R.y, lfp: L.p, rfp: R.p, lfz: o.width ?? 0.1, rfz: o.width ?? 0.1,
    lhx: base.lhx + (R.x / o.stride) * o.arm, rhx: base.rhx + (L.x / o.stride) * o.arm,
    lhy: base.lhy + (o.armLift ?? 0) + (o.run ? 0.1 : 0) * (R.x / o.stride > 0 ? 1 : 0), rhy: base.rhy + (o.armLift ?? 0),
    vel: o.vel, ...extra,
  };
}

// ---------------------------------------------------------------- proportions
export interface Proportions {
  legU: number; legL: number; ankleH: number; footL: number; hipW: number; waist: number; chestLen: number; shW: number; shDrop: number;
  neckL: number; headR: number; armU: number; armL: number; handR: number; toeOut: number;
}
export const DEFAULT_PROP: Proportions = {
  legU: 50, legL: 52, ankleH: 7, footL: 26, hipW: 9, waist: 20, chestLen: 34, shW: 19, shDrop: 3, neckL: 8, headR: 14, armU: 32, armL: 30, handR: 5.5, toeOut: 8,
};
export interface Sol {
  P: Proportions; pose: HPose;
  j: Record<string, V3>;
  frames: { pelvis: Frame; chest: Frame; head: Frame; weapon: Frame; footL: Frame; footR: Frame };
  wdir: V3; restY: number;
}
export interface SolveOpts { grip?: number; span?: number; mount?: { saddle: V3; chain: Ang[] } }
export const BONES: [string, string][] = [
  ['pelvis', 'waist'], ['waist', 'chest'], ['chest', 'neck'], ['neck', 'head'], ['chest', 'shL'], ['chest', 'shR'],
  ['shL', 'elbL'], ['elbL', 'wristL'], ['shR', 'elbR'], ['elbR', 'wristR'], ['pelvis', 'hipL'], ['pelvis', 'hipR'],
  ['hipL', 'kneeL'], ['kneeL', 'ankleL'], ['ankleL', 'toeL'], ['hipR', 'kneeR'], ['kneeR', 'ankleR'], ['ankleR', 'toeR'],
];

export function solveHumanoid(P: Proportions, p: HPose, o: SolveOpts = {}): Sol {
  const Ll = P.legU + P.legL, La = P.armU + P.armL;
  const restY = Ll * 0.985 + P.ankleH;
  const pelvis = V(p.px * Ll, restY + p.py * Ll, p.pz * Ll);
  const pA: Ang = { yaw: p.hipYaw, roll: p.hipRoll, pitch: p.hipPitch };
  const cA: Ang = { pitch: p.lean, roll: p.side, yaw: p.twist };
  const fP = frameOf(pelvis, [pA]);
  const waist = fp(fP, 0, P.waist, 0);
  const fC = frameOf(waist, [cA, pA]);
  const chestMid = fp(fC, 0, P.chestLen * 0.5, 0);
  const neckBase = fp(fC, 0, P.chestLen, 0);
  const fN = frameOf(neckBase, [{ pitch: p.hp * 0.35, yaw: p.hy * 0.4, roll: p.hr * 0.3 }, cA, pA]);
  const neckTop = fp(fN, 0, P.neckL, 0);
  const fH = frameOf(neckTop, [{ pitch: p.hp, yaw: p.hy, roll: p.hr }, cA, pA]);
  const headC = fp(fH, P.headR * 0.05, P.headR * 0.85, 0);
  const j: Record<string, V3> = { pelvis, waist, chest: chestMid, neckBase, neck: neckTop, head: headC };
  const sh = (s: number) => fp(fC, 0, P.chestLen - P.shDrop, s * P.shW);
  // legs
  const leg = (s: number, fx: number, fy: number, fz: number, pitch: number) => {
    const hip = fp(fP, 0, 0, s * P.hipW);
    const tgt = V(fx * Ll, P.ankleH + fy * Ll, s * (P.hipW + fz * Ll));
    const pole = rotChain(V(1, 0, s * 0.14), [pA]);
    const r = ik2(hip, tgt, P.legU, P.legL, pole);
    const fdir = rot(rot(V(1, 0, 0), { pitch }), { yaw: p.hipYaw * 0.7 + s * P.toeOut });
    return { hip, knee: r.mid, ankle: r.end, toe: add(r.end, mul(fdir, P.footL)), heel: add(sub(r.end, mul(fdir, P.footL * 0.24)), V(0, -P.ankleH * 0.4, 0)), fdir };
  };
  const lg = leg(-1, p.lfx, p.lfy, p.lfz, p.lfp), rg = leg(1, p.rfx, p.rfy, p.rfz, p.rfp);
  Object.assign(j, { hipL: lg.hip, kneeL: lg.knee, ankleL: lg.ankle, toeL: lg.toe, heelL: lg.heel, hipR: rg.hip, kneeR: rg.knee, ankleR: rg.ankle, toeR: rg.toe, heelR: rg.heel });
  // weapon axis
  const wdir = rot(rot(V(1, 0, 0), { pitch: -p.wp }), { yaw: p.wy });
  const arm = (s: number, hx: number, hy: number, hz: number, override?: V3) => {
    const shoulder = sh(s);
    const tgt = override ?? add(shoulder, rotChain(V(hx * La, hy * La, s * hz * La), [cA, pA]));
    const pole = rotChain(V(-0.6, -0.5, s * 0.9), [cA, pA]);
    const r = ik2(shoulder, tgt, P.armU, P.armL, pole);
    const hand = add(r.end, mul(norm(sub(r.end, r.mid)), P.handR * 0.9));
    return { shoulder, elbow: r.mid, wrist: r.end, hand };
  };
  const ra = arm(1, p.rhx, p.rhy, p.rhz);
  let lOverride: V3 | undefined;
  const g = p.grip * (o.grip ?? 1);
  if (g > 0.001) {
    const authored = add(sh(-1), rotChain(V(p.lhx * La, p.lhy * La, -p.lhz * La), [cA, pA]));
    const locked = add(ra.hand, mul(wdir, o.span ?? 30));
    lOverride = { x: authored.x + (locked.x - authored.x) * g, y: authored.y + (locked.y - authored.y) * g, z: authored.z + (locked.z - authored.z) * g };
  }
  const la = arm(-1, p.lhx, p.lhy, p.lhz, lOverride);
  Object.assign(j, { shL: la.shoulder, elbL: la.elbow, wristL: la.wrist, handL: la.hand, shR: ra.shoulder, elbR: ra.elbow, wristR: ra.wrist, handR: ra.hand });
  // weapon frame: x along the weapon, origin = weapon butt (grip is positioned by the weapon asset's gripS)
  let wy = norm(sub(V(0, 1, 0), mul(wdir, dot(V(0, 1, 0), wdir))));
  if (Math.abs(wdir.y) > 0.98) wy = V(0, 0, 1);
  let wz = cross(wdir, wy);
  const rr = (p.wr * Math.PI) / 180, c = Math.cos(rr), s = Math.sin(rr);
  const wy2 = add(mul(wy, c), mul(wz, s)), wz2 = add(mul(wz, c), mul(wy, -s));
  const frames = {
    pelvis: fP, chest: fC, head: fH,
    weapon: { o: ra.hand, x: wdir, y: wy2, z: wz2 } as Frame,
    footL: { o: lg.ankle, x: lg.fdir, y: V(0, 1, 0), z: V(0, 0, 1) } as Frame,
    footR: { o: rg.ankle, x: rg.fdir, y: V(0, 1, 0), z: V(0, 0, 1) } as Frame,
  };
  const sol: Sol = { P, pose: p, j, frames, wdir, restY };
  // global transform: turn about root, or rotate about the pelvis onto a saddle
  const pel0 = pelvis;
  const fn = o.mount
    ? (q: V3) => add(o.mount!.saddle, rotChain(sub(q, pel0), o.mount!.chain))
    : p.spin ? (q: V3) => rot(q, { yaw: p.spin }) : null;
  if (fn) xform(sol, fn);
  return sol;
}
function xform(sol: Sol, fn: (p: V3) => V3) {
  for (const k of Object.keys(sol.j)) sol.j[k] = fn(sol.j[k]);
  const dirf = (f: Frame, d: V3) => sub(fn(add(f.o, d)), fn(f.o));
  for (const f of Object.values(sol.frames)) { const x = dirf(f, f.x), y = dirf(f, f.y), z = dirf(f, f.z); f.o = fn(f.o); f.x = x; f.y = y; f.z = z; }
  sol.wdir = norm(sub(fn(add(V(0, 0, 0), sol.wdir)), fn(V(0, 0, 0))));
}
export { clampN };
