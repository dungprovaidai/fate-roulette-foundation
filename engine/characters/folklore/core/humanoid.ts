// Skeletal rig solver for bipedal / spirit characters: FK spine (+ undulation wave), two-bone IK arms & legs,
// weapon grip frames, foot contact, and the clip authoring DSL. Rig space: y up, +x = character's LEFT, +z = forward.
import { DEG, EaseName, M3, V3, add, ap, clamp, cross, ease, ik2, lerp, mEuler, mMul, mRx, mRy, mRz, mix3, mul, norm, len, rotAxis, sub } from './math';

export interface Dims {
  thigh: number; shin: number; ankle: number; foot: number; hipW: number;
  sp1: number; sp2: number; sp3: number; neck: number; headC: number; shW: number; shY: number;
  upper: number; fore: number; hand: number; toeOut: number;
}
export const POSE0 = {
  rx: 0, ry: 0, rz: 0, yaw: 0, lean: 0, hipR: 0, bend: 0, twist: 0, side: 0, wave: 0, wph: 0,
  hp: 0, hy: 0, hr: 0,
  lhx: 0, lhy: 0, lhz: 0, rhx: 0, rhy: 0, rhz: 0, lpe: 0, rpe: 0,
  lfx: 0, lfy: 0, lfz: 0, rfx: 0, rfy: 0, rfz: 0, lfp: 0, rfp: 0,
  wp: -80, wy: 0, wr: 0, grip2: 0, wo: 0,
  lhc: 0.2, rhc: 0.2, lhs: 0, rhs: 0,
  c1: 0, c2: 0, c3: 0, // character-specific channels
  alpha: 1, cut: 0, glow: 0, wind: 0,
};
export type Pose = typeof POSE0;
export const POSE_KEYS = Object.keys(POSE0) as (keyof Pose)[];

export function makeRest(D: Dims, over: Partial<Pose> = {}): Pose {
  const restH = (D.thigh + D.shin + D.ankle) * 0.985;
  const shY = restH + D.sp1 + D.sp2 + D.sp3 - D.shY;
  const handY = shY - (D.upper + D.fore) * 0.9;
  return {
    ...POSE0,
    lhx: D.shW + 5, lhy: handY, lhz: 3, rhx: -(D.shW + 5), rhy: handY, rhz: 3,
    lfx: D.hipW + 3, rfx: -(D.hipW + 3),
    ...over,
  };
}
export const blendPose = (a: Pose, b: Pose, w: number): Pose => {
  const o = { ...a };
  for (const k of POSE_KEYS) o[k] = lerp(a[k], b[k], w);
  return o;
};

export type KF = [number, Partial<Pose>, EaseName?];
/** keyframed pose track: each key inherits from the previous key; eases apply to the segment ENDING at that key */
export function keyPose(base: Pose, t: number, ks: KF[]): Pose {
  const full: Pose[] = [];
  let prev = base;
  for (const k of ks) { prev = { ...prev, ...k[1] }; full.push(prev); }
  if (t <= ks[0][0]) return full[0];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) {
      const fn = ease[ks[i][2] ?? 'inOut'];
      return blendPose(full[i - 1], full[i], fn(clamp((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0] || 1))));
    }
  }
  return full[full.length - 1];
}

export type ClipCat = 'idle' | 'locomotion' | 'combat' | 'reaction' | 'signature' | 'state';
export interface Contact { f: number; kind: 'footL' | 'footR' | 'strike' | 'impact' | 'release' | 'grab' | 'splash'; sock?: string }
export interface Clip {
  id: string; label: string; cat: ClipCat; dur: number; loop: boolean;
  /** ground speed (rig units / frame, along heading) for cloth drag & root-motion consumers */
  speed: number | ((t: number) => number);
  contacts: Contact[];
  weapon?: WeaponState; weaponAt?: (t: number) => WeaponState;
  pose: (t: number) => Pose;
}
export interface ClipMeta { id: string; label: string; cat: ClipCat; loop?: boolean; speed?: number | ((t: number) => number); contacts?: Contact[]; dur?: number; weapon?: WeaponState; weaponAt?: (t: number) => WeaponState }
/** keyed clip; optional `post` layers procedural motion on top of the keys */
export function clipK(base: Pose, meta: ClipMeta, ks: KF[], post?: (t: number, p: Pose) => void): Clip {
  const dur = meta.dur ?? ks[ks.length - 1][0];
  return {
    id: meta.id, label: meta.label, cat: meta.cat, dur, loop: !!meta.loop, speed: meta.speed ?? 0, contacts: meta.contacts ?? [], weapon: meta.weapon, weaponAt: meta.weaponAt,
    pose: (t) => { const p = keyPose(base, t, ks); if (post) post(t, p); return p; },
  };
}
/** fully procedural clip */
export function clipP(meta: ClipMeta & { dur: number }, fn: (t: number) => Pose): Clip {
  return { id: meta.id, label: meta.label, cat: meta.cat, dur: meta.dur, loop: !!meta.loop, speed: meta.speed ?? 0, contacts: meta.contacts ?? [], weapon: meta.weapon, weaponAt: meta.weaponAt, pose: fn };
}
/** gait: phase 0..1; stance 0..0.5 (foot slides back at ground speed), swing 0.5..1 (arc forward). */
export function gait(ph: number, A: number, lift: number) {
  const p = ((ph % 1) + 1) % 1;
  if (p < 0.5) return { z: A - 2 * A * (p / 0.5), y: 0, pitch: lerpN(-10, 14, p / 0.5) };
  const s = (p - 0.5) / 0.5;
  const e = ease.inOut(s);
  return { z: -A + 2 * A * e, y: lift * Math.pow(Math.sin(Math.PI * s), 0.8), pitch: lerpN(14, -12, e) };
}
const lerpN = lerp;

// ------------------------------------------------------------------ solver
export type WeaponState = 'drawn' | 'sheathed' | 'none';
export interface WeaponRig { hand: 'R' | 'L'; twoHandDist: number; sheath?: { pos: V3; dir: V3; roll?: number }; gripLen?: number }
export interface WFrame { o: V3; u: V3; v: V3; n: V3 }
export interface Skel {
  D: Dims; B: M3; P: M3; C: M3; Hf: M3; root: V3; hips: V3;
  spine: { p: V3; m: M3 }[]; top: V3; neck: V3; head: V3;
  shL: V3; shR: V3; elL: V3; elR: V3; wrL: V3; wrR: V3;
  hipL: V3; hipR: V3; knL: V3; knR: V3; anL: V3; anR: V3;
  heelL: V3; heelR: V3; toeL: V3; toeR: V3; fdirL: V3; fdirR: V3;
  weapon: WFrame | null; holdR: boolean; holdL: boolean;
}

export function solve(p: Pose, D: Dims, ws: WeaponState, W?: WeaponRig): Skel {
  const restH = (D.thigh + D.shin + D.ankle) * 0.985;
  const B = mRy(p.yaw * DEG);
  const root: V3 = [p.rx, 0, p.rz];
  const toW = (v: V3): V3 => add(root, ap(B, v));
  const hips = toW([0, restH + p.ry, 0]);
  const P = mMul(B, mMul(mRx(p.lean * DEG), mRz(p.hipR * DEG)));
  const lens = [D.sp1, D.sp2, D.sp3];
  const spine = [{ p: hips, m: P }];
  let M = P, pos = hips;
  for (let i = 0; i < 3; i++) {
    const ph = p.wph - i * 0.9;
    M = mMul(M, mEuler(p.bend / 3 + p.wave * Math.sin(ph), p.twist / 3 + p.wave * 0.5 * Math.cos(ph), p.side / 3 + p.wave * 0.3 * Math.sin(ph + 1)));
    pos = add(pos, ap(M, [0, lens[i], 0]));
    spine.push({ p: pos, m: M });
  }
  const C = M, top = pos;
  const shL = add(top, ap(C, [D.shW, -D.shY, 0]));
  const shR = add(top, ap(C, [-D.shW, -D.shY, 0]));
  const Hf = mMul(C, mEuler(p.hp, p.hy, p.hr));
  const nm = mMul(C, mEuler(p.hp * 0.35, p.hy * 0.35, p.hr * 0.35));
  const neck = add(top, ap(nm, [0, D.neck, 0]));
  const head = add(neck, ap(Hf, [0, D.headC, 0]));

  const pole = (s: number, fl: number): V3 => ap(C, [s * (0.55 + 0.5 * fl), -0.35, -0.8]);
  const arm = (s: number, sh: V3, tgt: V3, fl: number) => { const r = ik2(sh, tgt, D.upper, D.fore, pole(s, fl)); return { el: r.mid, wr: r.end }; };
  const hand = W?.hand ?? 'R';
  const tL = toW([p.lhx, p.lhy, p.lhz]);
  const tR = toW([p.rhx, p.rhy, p.rhz]);
  let aL: { el: V3; wr: V3 };
  let aR: { el: V3; wr: V3 };

  let weapon: WFrame | null = null;
  let holdR = false, holdL = false;
  const frameOf = (o: V3, a: V3, roll: number): WFrame => {
    let n0 = cross(a, [0, 1, 0]);
    if (len(n0) < 0.25) n0 = ap(B, [1, 0, 0]);
    let n = norm(n0);
    n = norm(rotAxis(n, a, roll * DEG));
    return { o, u: a, v: cross(n, a), n };
  };
  const aimDir = (): V3 => norm(ap(B, [Math.sin(p.wy * DEG) * Math.cos(p.wp * DEG), Math.sin(p.wp * DEG), Math.cos(p.wy * DEG) * Math.cos(p.wp * DEG)]));
  if (ws === 'drawn') {
    const main = hand === 'R' ? arm(-1, shR, tR, p.rpe) : arm(1, shL, tL, p.lpe);
    const fd = norm(sub(main.wr, main.el));
    weapon = frameOf(add(main.wr, mul(fd, 6)), aimDir(), p.wr);
    const off = hand === 'R' ? tL : tR;
    const offT = mix3(off, add(weapon.o, mul(weapon.u, -(W?.twoHandDist ?? 20))), p.grip2);
    const other = hand === 'R' ? arm(1, shL, offT, p.lpe) : arm(-1, shR, offT, p.rpe);
    if (hand === 'R') { aR = main; aL = other; holdR = true; holdL = p.grip2 > 0.5; }
    else { aL = main; aR = other; holdL = true; holdR = p.grip2 > 0.5; }
  } else {
    aL = arm(1, shL, tL, p.lpe);
    aR = arm(-1, shR, tR, p.rpe);
    if (ws === 'sheathed' && W?.sheath) {
      const a = norm(ap(P, W.sheath.dir));
      weapon = frameOf(add(hips, ap(P, W.sheath.pos)), a, W.sheath.roll ?? 0);
    }
  }

  const leg = (s: number, fx: number, fy: number, fz: number, fp: number) => {
    const hip = add(hips, ap(P, [s * D.hipW, 0, 0]));
    const ankle = toW([fx, D.ankle + fy, fz]);
    const r = ik2(hip, ankle, D.thigh, D.shin, ap(P, [s * 0.1, 0, 1]));
    const auto = Math.asin(clamp(fy / D.foot, 0, 0.64)) / DEG;
    const pitch = auto + fp;
    const f = ap(mMul(B, mRy(s * D.toeOut * DEG)), [0, -Math.sin(pitch * DEG), Math.cos(pitch * DEG)]);
    const base = add(r.end, [0, -D.ankle, 0]);
    return { hip, kn: r.mid, an: r.end, heel: add(base, mul(f, -D.foot * 0.22)), toe: add(base, mul(f, D.foot)), f };
  };
  const lL = leg(1, p.lfx, p.lfy, p.lfz, p.lfp);
  const lR = leg(-1, p.rfx, p.rfy, p.rfz, p.rfp);

  return {
    D, B, P, C, Hf, root, hips, spine, top, neck, head, shL, shR, elL: aL.el, elR: aR.el, wrL: aL.wr, wrR: aR.wr,
    hipL: lL.hip, hipR: lR.hip, knL: lL.kn, knR: lR.kn, anL: lL.an, anR: lR.an, heelL: lL.heel, heelR: lR.heel,
    toeL: lL.toe, toeR: lR.toe, fdirL: lL.f, fdirR: lR.f, weapon, holdR, holdL,
  };
}
export const skelBones = (s: Skel): [V3, V3][] => [
  ...s.spine.slice(1).map((j, i) => [s.spine[i].p, j.p] as [V3, V3]),
  [s.top, s.neck], [s.neck, s.head], [s.shL, s.shR],
  [s.shL, s.elL], [s.elL, s.wrL], [s.shR, s.elR], [s.elR, s.wrR],
  [s.hipL, s.knL], [s.knL, s.anL], [s.anL, s.toeL], [s.hipR, s.knR], [s.knR, s.anR], [s.anR, s.toeR], [s.hipL, s.hipR],
];
