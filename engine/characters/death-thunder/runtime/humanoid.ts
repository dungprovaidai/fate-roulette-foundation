// Shared 3D-lite humanoid rig: FK spine, two-bone IK arms/legs, weapon grip solving (two-hand lock), gait generator.
import { Pose, V3, add, clamp, euler, ik3, lerp, lerp3, madd, mul, rotY, sub, v3, ease, TAU, DEG } from './core';

export interface HDims {
  thigh: number; shin: number; ankleH: number; foot: number;
  torso: number; neck: number; headR: number;
  shoulderW: number; hipW: number;
  upper: number; fore: number; hand: number;
}
export const HP0: Pose = {
  rx: 0, ry: 0, rz: 0, yaw: 0, lean: 0, bend: 0, twist: 0, chest: 0, hp: 0, hy: 0, hr: 0,
  lhx: 10, lhy: -62, lhz: 30, rhx: 10, rhy: -62, rhz: -30, lel: 0.7, rel: 0.7,
  lfx: 0, lfy: 0, lfz: 14, rfx: 0, rfy: 0, rfz: -14, lfp: 0, rfp: 0,
  wDet: 0, wx: 0, wy: 0, wz: 0, wa: 8, wr: 0, wyaw: 0, twoH: 0, wspin: 0, wtw: 0,
  gv: 0, cape: 0, fx: 0, jaw: 0, hover: 0,
};

export interface HSkel {
  pelvis: V3; chest: V3; neck: V3; head: V3;
  hipL: V3; hipR: V3; kneeL: V3; kneeR: V3; ankL: V3; ankR: V3; toeL: V3; toeR: V3; heelL: V3; heelR: V3;
  shL: V3; shR: V3; elL: V3; elR: V3; haL: V3; haR: V3;
  chestFrame: { yaw: number; pitch: number; roll: number };
  headFrame: { yaw: number; pitch: number; roll: number };
  pelvisFrame: { yaw: number; pitch: number; roll: number };
  wButt: V3; wAxis: V3; wFwd: V3; wLat: V3; wTip: (len: number) => V3;
  up: V3; fwd: V3; left: V3; // chest frame axes
}
export interface HWeapon { grip: number; span: number } // grip: distance from butt to right hand; span: right hand -> left hand along axis

export function solveHumanoid(p: Pose, D: HDims, W: HWeapon): HSkel {
  const legLen = D.thigh + D.shin + D.ankleH;
  const hipH = legLen * 0.975;
  const pelvis = v3(p.rx, hipH + p.ry + p.hover, p.rz);
  const pf = { yaw: p.yaw, pitch: p.lean * 0.4, roll: p.bend * 0.4 };
  const cf = { yaw: p.yaw + p.twist, pitch: p.lean + p.chest, roll: p.bend };
  const hf = { yaw: cf.yaw + p.hy, pitch: cf.pitch + p.hp, roll: cf.roll + p.hr };
  const E = (v: V3, f: { yaw: number; pitch: number; roll: number }) => euler(v, f.yaw, f.pitch, f.roll);
  const chest = add(pelvis, E(v3(0, D.torso * 0.5, 0), pf));
  const neck = add(chest, E(v3(0, D.torso * 0.5, 0), cf));
  const head = add(neck, add(E(v3(0, D.neck, 0), cf), E(v3(0, D.headR * 0.9, 0), hf)));
  const sc = add(chest, E(v3(0, D.torso * 0.3, 0), cf));
  const shL = add(sc, E(v3(0, 0, D.shoulderW), cf));
  const shR = add(sc, E(v3(0, 0, -D.shoulderW), cf));
  const hipL = add(pelvis, E(v3(0, 0, D.hipW), pf));
  const hipR = add(pelvis, E(v3(0, 0, -D.hipW), pf));
  // weapon
  const axisChest = euler(euler(v3(0, 1, 0), p.wyaw, p.wa, p.wr), cf.yaw, cf.pitch, cf.roll);
  const axisWorld = euler(v3(0, 1, 0), p.wyaw, p.wa + p.wspin, p.wr);
  const axis = lerp3(axisChest, axisWorld, p.wDet);
  const naxis = mul(axis, 1 / (Math.hypot(axis.x, axis.y, axis.z) || 1));
  const fwdChest = euler(euler(v3(1, 0, 0), p.wyaw, p.wa, p.wr), cf.yaw, cf.pitch, cf.roll);
  const fwdWorld = euler(v3(1, 0, 0), p.wyaw, p.wa + p.wspin, p.wr);
  const wf0 = lerp3(fwdChest, fwdWorld, p.wDet);
  const kk = mul(axis, 1 / (Math.hypot(axis.x, axis.y, axis.z) || 1));
  const th = (p.wtw || 0) * DEG;
  const kx = { x: kk.y * wf0.z - kk.z * wf0.y, y: kk.z * wf0.x - kk.x * wf0.z, z: kk.x * wf0.y - kk.y * wf0.x };
  const kd = kk.x * wf0.x + kk.y * wf0.y + kk.z * wf0.z;
  const wf = { x: wf0.x * Math.cos(th) + kx.x * Math.sin(th) + kk.x * kd * (1 - Math.cos(th)), y: wf0.y * Math.cos(th) + kx.y * Math.sin(th) + kk.y * kd * (1 - Math.cos(th)), z: wf0.z * Math.cos(th) + kx.z * Math.sin(th) + kk.z * kd * (1 - Math.cos(th)) };
  const wLat = { x: wf.y * naxis.z - wf.z * naxis.y, y: wf.z * naxis.x - wf.x * naxis.z, z: wf.x * naxis.y - wf.y * naxis.x };
  // hands
  let tR = add(sc, E(v3(p.rhx, p.rhy + D.torso * 0.0, p.rhz), cf));
  let tL = add(sc, E(v3(p.lhx, p.lhy, p.lhz), cf));
  const wAbs = add(v3(p.rx + p.wx, p.wy, p.rz + p.wz), v3(0, 0, 0));
  // right hand grip
  const reach = D.upper + D.fore;
  const clampT = (s: V3, t: V3) => {
    const d = sub(t, s), l = Math.hypot(d.x, d.y, d.z);
    return l > reach * 0.995 ? madd(s, d, (reach * 0.995) / l) : t;
  };
  tR = clampT(shR, tR);
  const butt = lerp3(madd(tR, naxis, -W.grip), wAbs, p.wDet);
  if (p.twoH > 0) {
    const gripL = madd(butt, naxis, W.grip + W.span);
    tL = lerp3(tL, clampT(shL, gripL), p.twoH * (1 - p.wDet));
  }
  const poleA = (side: number, out: number) => E(v3(-0.5, -0.7, side * out), cf);
  const aL = ik3(shL, clampT(shL, tL), D.upper, D.fore, poleA(1, p.lel));
  const aR = ik3(shR, tR, D.upper, D.fore, poleA(-1, p.rel));
  // legs (ground-space targets)
  const ankTarget = (fx: number, fy: number, fz: number) => v3(p.rx + fx, D.ankleH + Math.max(0, fy), fz + p.rz);
  const kneePole = (s: number) => euler(v3(1, 0, s * 0.12), p.yaw, 0, 0);
  const aLeg = ik3(hipL, ankTarget(p.lfx, p.lfy, p.lfz), D.thigh, D.shin, kneePole(1));
  const bLeg = ik3(hipR, ankTarget(p.rfx, p.rfy, p.rfz), D.thigh, D.shin, kneePole(-1));
  const footDir = (pitch: number, side: number) => euler(v3(1, 0, 0), p.yaw * 0.5 + side * 8, 0, 0) && rotY(v3(Math.cos(pitch * DEG), -Math.sin(pitch * DEG), 0), p.yaw * 0.5 + side * 8);
  const mk = (ank: V3, pitch: number, side: number) => {
    const d = footDir(pitch, side);
    return { toe: add(ank, add(mul(d, D.foot * 0.78), v3(0, -D.ankleH * 0.82, 0))), heel: add(ank, add(mul(d, -D.foot * 0.22), v3(0, -D.ankleH * 0.9, 0))) };
  };
  const fL = mk(aLeg.end, p.lfp, 1), fR = mk(bLeg.end, p.rfp, -1);
  return {
    pelvis, chest, neck, head, hipL, hipR, kneeL: aLeg.mid, kneeR: bLeg.mid, ankL: aLeg.end, ankR: bLeg.end,
    toeL: fL.toe, toeR: fR.toe, heelL: fL.heel, heelR: fR.heel,
    shL, shR, elL: aL.mid, elR: aR.mid, haL: aL.end, haR: aR.end,
    chestFrame: cf, headFrame: hf, pelvisFrame: pf,
    wButt: butt, wAxis: naxis, wFwd: wf, wLat, wTip: (l) => madd(butt, naxis, l),
    up: E(v3(0, 1, 0), cf), fwd: E(v3(1, 0, 0), cf), left: E(v3(0, 0, 1), cf),
  };
}

/** Biped gait: returns channels for feet, body bob and arm counter-swing. ph in cycles. */
export function bipedGait(ph: number, o: { stride: number; lift: number; bob: number; duty?: number; width: number; lean?: number; swing?: number; sway?: number; pitch?: number }): Pose {
  const duty = o.duty ?? 0.6;
  const foot = (phi: number) => {
    const f = ((phi % 1) + 1) % 1;
    if (f < duty) {
      const u = f / duty;
      return { x: lerp(o.stride / 2, -o.stride / 2, u), y: 0, pitch: lerp(-8, 24, ease.inQuad(u)) * (o.pitch ?? 1) };
    }
    const u = (f - duty) / (1 - duty);
    const e = ease.inOutCubic(u);
    return { x: lerp(-o.stride / 2, o.stride / 2, e), y: Math.sin(u * Math.PI) * o.lift, pitch: lerp(30, -14, ease.outQuad(u)) * (o.pitch ?? 1) };
  };
  const L = foot(ph), R = foot(ph + 0.5);
  const sw = o.swing ?? 1;
  const arm = Math.cos(ph * TAU);
  return {
    lfx: L.x, lfy: L.y, rfx: R.x, rfy: R.y, lfp: L.pitch, rfp: R.pitch, lfz: o.width, rfz: -o.width,
    ry: -o.bob * (0.5 - 0.5 * Math.cos(ph * TAU * 2)) - o.bob * 0.5,
    rz: Math.sin(ph * TAU) * (o.sway ?? 0), twist: -arm * 8 * sw, lean: o.lean ?? 0, bend: Math.sin(ph * TAU) * 2.2,
  };
}
export const gaitArms = (ph: number, amp: number, base: { x: number; y: number; z: number }): Pose => ({
  lhx: base.x - Math.cos(ph * TAU) * amp, lhy: base.y + Math.max(0, Math.cos(ph * TAU)) * amp * 0.25, lhz: base.z,
  rhx: base.x + Math.cos(ph * TAU) * amp, rhy: base.y + Math.max(0, -Math.cos(ph * TAU)) * amp * 0.25, rhz: -base.z,
});
export const sumV = (a: V3, b: V3) => add(a, b);
export const clampN = clamp;
