// Specialised 2.5D humanoid rig solver: IK legs with planted feet, FK arms, spine/torso cross-sections, head frame
// with a 3D face-feature mapper, hair/cloth chains driven by pose history. Proportions are per-character (HDims) so
// Poseidon, the Boogeyman and the Toy General share maths but never a body.
import { DEG, clamp, noise1 } from '../../../core/math';
import { V3, V, add3, sub3, mul3, norm3, cross3, lerp3, rotY, rotX, dirFrom, ik2, Projector } from './vec3';
import type { Pt } from './paint';

export interface HDims { hipW: number; shW: number; thigh: number; shin: number; ankle: number; foot: number; torso: number; neck: number; headR: number; upper: number; fore: number; hand: number }

export const H_REST = {
  px: 0, py: 0, pz: 0, yaw: 0, crouch: 0,
  lean: 0, twist: 0, roll: 0, hp: 0, hy: 0, hr: 0,
  lp: 4, la: 8, le: 14, rp: -3, ra: 8, re: 14,
  lfx: 0, lfy: 0, lfz: 0, lfp: 0, rfx: 0, rfy: 0, rfz: 0, rfp: 0,
  wp: 0, wa: 0, wr: 0, grip: 0.4,
  eyes: 1, brow: 0, mouth: 0, smile: 0, look: 0,
  c1: 0, c2: 0, c3: 0, v: 0,
};
export type HPose = typeof H_REST;

export interface Frame3 { c: V3; right: V3; up: V3; fwd: V3 }
export interface HJoints {
  pelvis: V3; hipL: V3; hipR: V3; kneeL: V3; kneeR: V3; ankleL: V3; ankleR: V3; toeL: V3; toeR: V3; heelL: V3; heelR: V3;
  neckBase: V3; shL: V3; shR: V3; elL: V3; elR: V3; wrL: V3; wrR: V3; handL: V3; handR: V3;
  armDirR: V3; armDirL: V3; foreDirR: V3; foreDirL: V3;
  hipFrame: Frame3; chestFrame: Frame3; head: Frame3 & { R: number };
}

export const restHipY = (d: HDims) => -((d.thigh + d.shin) * 0.97 + d.ankle);

export function solveH(p: HPose, d: HDims): HJoints {
  const pelvis = V(p.px, restHipY(d) + p.py + p.crouch, p.pz);
  const R = (v: V3) => rotY(v, p.yaw);
  const hipR = add3(pelvis, R(V(-d.hipW / 2, 0, 0)));
  const hipL = add3(pelvis, R(V(d.hipW / 2, 0, 0)));
  const ankleOf = (side: number, fx: number, fy: number, fz: number) => {
    const a = R(V(side * d.hipW * 0.46 + fx, 0, fz));
    return V(a.x, -(d.ankle + fy), a.z);
  };
  const ankleL = ankleOf(1, p.lfx, p.lfy, p.lfz), ankleR = ankleOf(-1, p.rfx, p.rfy, p.rfz);
  const legL = ik2(hipL, ankleL, d.thigh, d.shin, R(V(0.12, 0, 1)));
  const legR = ik2(hipR, ankleR, d.thigh, d.shin, R(V(-0.12, 0, 1)));
  const foot = (a: V3, fp: number) => {
    const s = Math.sin(fp * DEG), c = Math.cos(fp * DEG);
    return {
      toe: add3(a, R(V(0, d.ankle * 0.92 + s * d.foot * 0.78, c * d.foot * 0.78))),
      heel: add3(a, R(V(0, d.ankle * 0.92 - s * d.foot * 0.2, -c * d.foot * 0.22))),
    };
  };
  const fL = foot(legL.end, p.lfp), fR = foot(legR.end, p.rfp);

  const lean = p.lean * DEG, roll = p.roll * DEG;
  const u = norm3(R(V(Math.sin(roll) * Math.cos(lean), -Math.cos(roll) * Math.cos(lean), Math.sin(lean))));
  const neckBase = add3(pelvis, mul3(u, d.torso));
  const sy = p.yaw + p.twist;
  const SR = (v: V3) => rotY(v, sy);
  const axis = SR(V(Math.cos(roll), Math.sin(roll), 0));
  const up = u;
  const chestFrame: Frame3 = { c: neckBase, right: axis, up, fwd: norm3(cross3(up, axis)) };
  const hipFrame: Frame3 = { c: pelvis, right: R(V(1, 0, 0)), up: V(0, -1, 0), fwd: R(V(0, 0, 1)) };
  const shBase = sub3(neckBase, mul3(u, d.torso * 0.075));
  const shL = add3(shBase, mul3(axis, d.shW / 2)), shR = add3(shBase, mul3(axis, -d.shW / 2));

  const arm = (side: number, sh: V3, pitch: number, abd: number, elb: number) => {
    const dU = SR(dirFrom(pitch, abd, side));
    const el = add3(sh, mul3(dU, d.upper));
    const dF = SR(dirFrom(pitch + elb, abd * 0.6, side));
    const wr = add3(el, mul3(dF, d.fore));
    return { el, wr, hand: add3(wr, mul3(dF, d.hand)), dU, dF };
  };
  const aL = arm(1, shL, p.lp, p.la, p.le), aR = arm(-1, shR, p.rp, p.ra, p.re);

  const hy = sy + p.hy, hp = p.hp * DEG, hr = p.hr * DEG;
  const hRot = (v: V3) => rotY(rotX(v, -p.hp), hy);
  const hUp = norm3(hRot(V(Math.sin(hr), -Math.cos(hr), 0)));
  const hFwd = norm3(hRot(V(0, 0, 1)));
  const hRight = norm3(hRot(V(Math.cos(hr), Math.sin(hr), 0)));
  const neckTop = add3(neckBase, mul3(norm3(lerp3(up, hUp, 0.5)), d.neck));
  void hp;
  const head = { c: add3(neckTop, mul3(hUp, d.headR * 0.82)), right: hRight, up: hUp, fwd: hFwd, R: d.headR };

  return {
    pelvis, hipL, hipR, kneeL: legL.mid, kneeR: legR.mid, ankleL: legL.end, ankleR: legR.end, toeL: fL.toe, toeR: fR.toe, heelL: fL.heel, heelR: fR.heel,
    neckBase, shL, shR, elL: aL.el, elR: aR.el, wrL: aL.wr, wrR: aR.wr, handL: aL.hand, handR: aR.hand,
    armDirL: aL.dU, armDirR: aR.dU, foreDirL: aL.dF, foreDirR: aR.dF, hipFrame, chestFrame, head,
  };
}

// ---------- torso cross-sections ----------
export interface TorsoRow { t: number; w: number; d: number; ox?: number }
export interface Section { c: V3; right: V3; fwd: V3; up: V3; w: number; d: number; t: number }
export function torsoSections(J: HJoints, rows: TorsoRow[]): Section[] {
  return rows.map((r) => {
    const c = lerp3(J.pelvis, J.neckBase, r.t);
    const right = norm3(lerp3(J.hipFrame.right, J.chestFrame.right, r.t));
    const up = norm3(lerp3(J.hipFrame.up, J.chestFrame.up, r.t));
    const fwd = norm3(lerp3(J.hipFrame.fwd, J.chestFrame.fwd, r.t));
    return { c: add3(c, mul3(right, r.ox ?? 0)), right, fwd, up, w: r.w, d: r.d, t: r.t };
  });
}
/** left/right silhouette points (screen space) for a stack of sections */
export function sectionEdges(secs: Section[], proj: Projector) {
  const pv = (v: V3) => proj(v);
  const L: Pt[] = [], Rr: Pt[] = [];
  for (const s of secs) {
    const pc = proj(s.c);
    const rv = pv(mul3(s.right, s.w)), fv = pv(mul3(s.fwd, s.d));
    const ex = Math.hypot(rv.x, fv.x);
    L.push({ x: pc.x - ex, y: pc.y });
    Rr.push({ x: pc.x + ex, y: pc.y });
  }
  return { L, R: Rr };
}
/** point on the section surface: u in [-1,1] across (character-left positive), side +1 front / -1 back */
export function surf(s: Section, u: number, side = 1, lift = 0): V3 {
  return add3(add3(add3(s.c, mul3(s.right, u * s.w)), mul3(s.fwd, side * s.d * Math.sqrt(Math.max(0, 1 - u * u)))), mul3(s.up, lift));
}

// ---------- head feature mapper ----------
/** Place a facial feature on the head sphere. u: -1 (character right) .. +1 (character left); v: -1 top .. +1 chin; returns projected point, visibility and foreshortening. */
export function facePoint(h: Frame3 & { R: number }, proj: Projector, u: number, v: number, depth = 1, rx = 1, ry = 1) {
  const uu = clamp(u, -1, 1);
  const w = Math.sqrt(Math.max(0, 1 - uu * uu * 0.92)) * depth;
  const p3 = add3(add3(add3(h.c, mul3(h.right, uu * h.R * rx)), mul3(h.up, -v * h.R * ry)), mul3(h.fwd, w * h.R * 0.95));
  const pp = proj(p3);
  const n = proj(add3(h.c, mul3(h.fwd, 1))); // facing vector projected relative
  const base = proj(h.c);
  void n; void base;
  const nrm = proj(V(h.fwd.x, h.fwd.y, h.fwd.z));
  // facing amount toward viewer for this surface normal (sphere normal approx = (u, -v, w))
  const nx = add3(add3(mul3(h.right, uu), mul3(h.up, -v * 0.6)), mul3(h.fwd, w));
  const vis = proj(nx).z; // >0 faces viewer
  return { x: pp.x, y: pp.y, z: pp.z, vis, fore: clamp(Math.abs(vis) / Math.max(0.2, Math.hypot(nx.x, nx.y, nx.z)), 0.12, 1), face: nrm.z };
}

// ---------- locomotion generators ----------
export interface CycleOpts { stride: number; lift: number; bob: number; arm: number; elbow: number; lean: number; duty: number; sway: number; twist: number; footPitch?: number; armBase?: number }
/** One planted-foot gait cycle. phase in [0,1). Stance foot slides back linearly (ground contact); swing foot arcs. */
export function gait(phase: number, o: CycleOpts): Partial<HPose> {
  const foot = (ph: number) => {
    const p = ((ph % 1) + 1) % 1;
    if (p < o.duty) { const s = p / o.duty; return { z: o.stride * (1 - 2 * s), y: 0, pitch: -14 * (1 - s) + 26 * Math.pow(s, 3) * (o.footPitch ?? 1) }; }
    const s = (p - o.duty) / (1 - o.duty);
    const sm = s * s * (3 - 2 * s);
    return { z: o.stride * (-1 + 2 * sm), y: Math.sin(Math.PI * s) * o.lift, pitch: 26 * (1 - s) - 14 * s - Math.sin(Math.PI * s) * 20 };
  };
  const L = foot(phase), Rr = foot(phase + 0.5);
  const bobv = o.bob * Math.cos(4 * Math.PI * phase);
  const swing = (z: number) => -(z / o.stride) * o.arm;
  const base = o.armBase ?? 0;
  return {
    lfz: L.z, lfy: L.y, lfp: L.pitch, rfz: Rr.z, rfy: Rr.y, rfp: Rr.pitch,
    py: bobv * -1 + o.bob * 0.5,
    pz: 0,
    lp: base + 4 + swing(L.z), rp: base - 3 + swing(Rr.z),
    le: 14 + o.elbow + Math.max(0, -swing(L.z)) * 0.7, re: 14 + o.elbow + Math.max(0, -swing(Rr.z)) * 0.7,
    twist: -Math.sin(2 * Math.PI * phase) * o.twist * -1,
    roll: Math.sin(2 * Math.PI * phase) * o.sway,
    lean: o.lean,
    v: o.stride * 2 / o.duty / 20,
  };
}

// ---------- secondary motion ----------
/** pose-history chain: follow-the-leader points whose anchor is sampled from earlier frames */
export function trail(sample: (dt: number) => V3, n: number, lag: number): V3[] {
  const o: V3[] = [];
  for (let i = 0; i < n; i++) o.push(sample(i * lag));
  return o;
}
export const wind = (t: number, i: number, amp: number, seed = 0) => noise1(t * 0.07 + i * 0.9, seed) * amp;

export interface ArmSwing { L: V3; R: V3 }
export const side3 = (J: HJoints, s: 'L' | 'R') => (s === 'L' ? { sh: J.shL, el: J.elL, wr: J.wrL, hand: J.handL } : { sh: J.shR, el: J.elR, wr: J.wrR, hand: J.handR });
