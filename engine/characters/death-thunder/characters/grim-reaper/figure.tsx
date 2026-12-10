// THE GRIM REAPER — layered torn robes, hooded skull with spectral ember eyes, bone hands, ornate soul-scythe.
import React from 'react';
import { DEG, Pose, TAU, V3, add, cross, dot, euler, hash, lerp, madd, mul, norm, projVec, proj, smooth, spline3, sub, v3, len, rotY } from '../../runtime/core';
import { DrawCtx, Glow, Layered, Part, makeCtx, mesh, meshLines, pathOf, ringsAlong, tube, Ring } from '../../runtime/draw';
import { HDims, HSkel, HWeapon, solveHumanoid } from '../../runtime/humanoid';
import { mat } from '../../runtime/style';
import type { RenderOutput, ResolvedProps, Socket } from '../../runtime/types';
import { REAPER_CLIPS } from './clips';
import { reaperVfx } from './abilities';

export const REAPER_D: HDims = { thigh: 62, shin: 60, ankleH: 8, foot: 26, torso: 80, neck: 14, headR: 15, shoulderW: 31, hipW: 12, upper: 50, fore: 46, hand: 16 };
export const REAPER_W: HWeapon = { grip: 140, span: 52 };
export const SCYTHE_LEN = 238;
/** blade-tip position for a solved skeleton (used by ability trails) */
export function bladeTipOf(S: HSkel): V3 {
  const th = 1.85, Rb = 108;
  const T = madd(S.wButt, S.wAxis, SCYTHE_LEN + 2);
  return add(T, add(mul(S.wFwd, Rb * Math.sin(th) * 0.98), mul(S.wAxis, Rb * 0.2 * Math.sin(th) - Rb * 0.62 * (1 - Math.cos(th)))));
}

export const RM = {
  bone: mat('bone', '#d9cfb4', { shade: '#8d7f78', light: '#f6efdc', outline: '#241a30', deep: '#4a3f52' }),
  cloak: mat('cloak', '#1d1a32', { shade: '#0f0d1f', light: '#3a3563', outline: '#05040c', rim: '#8a86ff', deep: '#06050f' }),
  mantle: mat('mantle', '#26213f', { shade: '#141128', light: '#4a4380', outline: '#06050d', rim: '#9b8dff', deep: '#08060f' }),
  inner: mat('inner', '#3d2266', { shade: '#1f1038', light: '#7a49b5', outline: '#0d0618', rim: '#c9a8ff', deep: '#0d0618' }),
  wood: mat('wood', '#3a2a36', { shade: '#1a1019', light: '#6e5262', outline: '#080408' }),
  steel: mat('steel', '#a9bdd2', { shade: '#4a5a78', light: '#f0fbff', outline: '#0a1020', rim: '#9ff3ff', deep: '#1b2438' }),
  edge: mat('edge', '#e9fbff', { shade: '#8fb6cc', light: '#ffffff', outline: '#0a1020', deep: '#4f6e88' }),
  gold: mat('gold', '#b8975a', { shade: '#5d4425', light: '#f3dc9a', outline: '#1d1206', deep: '#2a1c0b' }),
};
export const SPIRIT = '#62f4dc';

interface ExprDef { size: number; slant: number; glow: number; jaw: number; hp: number; eye: string; shiver: number; flick: number }
export const REAPER_EXPR: Record<string, ExprDef> = {
  neutral: { size: 1, slant: 0.1, glow: 1, jaw: 0, hp: 0, eye: SPIRIT, shiver: 0, flick: 0 },
  angry: { size: 0.9, slant: 1, glow: 1.5, jaw: 0.3, hp: 4, eye: '#c28bff', shiver: 0, flick: 0 },
  fearful: { size: 0.55, slant: -0.7, glow: 0.7, jaw: 0.75, hp: -3, eye: '#9fe9ff', shiver: 1, flick: 0 },
  confident: { size: 0.85, slant: 0.3, glow: 1.25, jaw: 0.12, hp: -5, eye: SPIRIT, shiver: 0, flick: 0 },
  surprised: { size: 1.5, slant: -0.25, glow: 1.4, jaw: 0.9, hp: -4, eye: '#b6fff0', shiver: 0, flick: 0 },
  exhausted: { size: 0.5, slant: -0.4, glow: 0.5, jaw: 0.3, hp: 9, eye: '#4cb8a8', shiver: 0, flick: 0.4 },
  injured: { size: 0.8, slant: 0.35, glow: 0.8, jaw: 0.18, hp: 6, eye: '#7fd9c8', shiver: 0.3, flick: 1 },
  judgement: { size: 0.7, slant: 0.6, glow: 1.8, jaw: 0.05, hp: -2, eye: '#d8a6ff', shiver: 0, flick: 0 },
};

const tr = <T,>(a: T[], f: number): T => a[Math.min(a.length - 1, Math.max(0, Math.round(f)))];
const prof = (arr: number[], f: number) => {
  const x = f * (arr.length - 1), i = Math.min(arr.length - 2, Math.floor(x));
  return lerp(arr[i], arr[i + 1], x - i);
};

export interface ReaperBuild { parts: Part[]; S: HSkel; sockets: Socket[]; rig: RenderOutput['rig']; pose: Pose; ctx: DrawCtx; scythe: { top: V3; tip: V3; mid: V3; base: V3 } | null }

export function reaperPose(p: ResolvedProps, tOverride?: number): Pose {
  const base = REAPER_CLIPS[p.clip].pose(tOverride ?? p.t);
  const pose: Pose = { ...base };
  pose.lfy += pose.hover; pose.rfy += pose.hover;
  pose.lean += p.damage * 7; pose.hp += p.damage * 8 + REAPER_EXPR[p.expression].hp;
  if (p.weapon === 'stowed') { Object.assign(pose, { wDet: 1, twoH: 0, wx: -30, wy: 36 + pose.hover, wz: -24, wa: 0, wspin: -64, wyaw: 0, wr: 0 }); }
  return pose;
}

export function buildReaper(p: ResolvedProps, pose: Pose): ReaperBuild {
  const ctx = makeCtx(p, 1.0);
  const D = REAPER_D;
  const S = solveHumanoid(pose, D, REAPER_W);
  const view = ctx.view;
  const P = (v: V3) => proj(v, view);
  const fr = p.frame;
  const ex = REAPER_EXPR[p.expression];
  const parts: Part[] = [];
  const hf = S.headFrame, cf = S.chestFrame, pf = S.pelvisFrame;
  const d0 = P(S.pelvis).d;
  const hasWeapon = p.weapon !== 'absent';
  const gripR = hasWeapon && pose.wDet < 0.5;
  const gripL = gripR && pose.twoH > 0.5;
  const dmg = p.damage;

  // ---------------- legs (under the robe; skeletal shins show beneath the hem when drifting)
  for (const side of [1, -1] as const) {
    const hip = side > 0 ? S.hipL : S.hipR, kn = side > 0 ? S.kneeL : S.kneeR, an = side > 0 ? S.ankL : S.ankR, toe = side > 0 ? S.toeL : S.toeR, heel = side > 0 ? S.heelL : S.heelR;
    const g = <g>
      {tube([hip, kn, an], [9, 7, 3.4], RM.cloak, ctx, { capStart: false }).el}
      {tube([an, toe], [2.8, 1.7], RM.bone, ctx).el}
      {tube([an, heel], [2.4, 1.8], RM.bone, ctx).el}
    </g>;
    parts.push({ d: d0 - 600, el: g });
  }

  // ---------------- robe (loft)
  const hemY = Math.max(6, 26 + pose.hover + pose.ry);
  const drag = -(pose.gv * 1.5 + pose.cape * 8);
  const sw = Math.sin(fr * 0.09) * 2.5 * (0.4 + pose.cape);
  const hemP = v3(S.pelvis.x + drag, hemY, S.pelvis.z + sw);
  const m1 = v3(S.pelvis.x + drag * 0.25, lerp(S.pelvis.y, hemY, 0.35), S.pelvis.z + sw * 0.2);
  const m2 = v3(S.pelvis.x + drag * 0.6, lerp(S.pelvis.y, hemY, 0.72), S.pelvis.z + sw * 0.6);
  const ctrl = [madd(S.neck, S.up, 4), madd(S.neck, S.up, -13), S.chest, add(S.pelvis, v3(0, -3, 0)), m1, m2, hemP];
  const pts = spline3(ctrl, 6);
  const RU = [15, 21, 23, 18, 22, 29, 38], RV = [23, 34, 30, 22, 28, 37, 50];
  const breath = 1 + Math.sin(fr * 0.07) * 0.012;
  const robeRings = ringsAlong(pts, (i, n) => prof(RU, i / (n - 1)) * breath, (i, n) => prof(RV, i / (n - 1)) * breath,
    (i, n) => rotY(v3(1, 0, 0), lerp(cf.yaw, pf.yaw, smooth(0, 0.55, i / (n - 1)))));
  const slitOK = (i: number, j: number) => i >= 3 && (j === 0 || j === 23);
  const robe = mesh(robeRings, ctx, {
    mat: RM.cloak, sides: 24, faceMat: (i, j) => (slitOK(i, j) ? RM.inner : null),
    skip: (i, j) => dmg > 0.15 && i > 8 && hash(i * 31 + j * 7) < dmg * 0.14,
    edge: { color: '#05040c', w: 0.15, a: 0.1 },
  });
  const folds = meshLines(robeRings, [0.55, 1.1, 1.7, 2.3, 3.0, 3.9, 4.5, 5.2], ctx, { from: 3 });
  const trim = meshLines(robeRings, [-0.13, 0.13], ctx, { from: 3, offset: 1.012 });
  const hemRing = robeRings[robeRings.length - 1];
  parts.push({
    d: d0, el: (
      <g>
        {robe.el}
        <path d={folds} fill="none" stroke="#04030a" strokeWidth={0.5} opacity={0.55} strokeLinecap="round" />
        <path d={trim} fill="none" stroke={SPIRIT} strokeWidth={0.7} opacity={0.55 * p.lighting.glow} strokeLinecap="round" />
      </g>
    ),
  });
  // hem tatters
  const NS = dmg > 0.5 ? 22 : 17;
  for (let k = 0; k < NS; k++) {
    const th = (k / NS) * TAU + 0.3;
    const r0 = hemRing;
    const base = add(r0.c, add(mul(r0.u, r0.ru * 0.96 * Math.cos(th)), mul(r0.v, r0.rv * 0.96 * Math.sin(th))));
    const rad = norm(add(mul(r0.u, Math.cos(th) / r0.ru), mul(r0.v, Math.sin(th) / r0.rv)));
    const L = 14 + Math.pow(hash(k * 17 + 3), 1.4) * 40 + (dmg > 0.3 ? hash(k) * 10 : 0);
    const wv = Math.sin(fr * 0.13 + k * 1.7) * (2 + pose.cape * 3);
    const dg = pose.gv * 1.4 + pose.cape * 5;
    const sp = [base, add(base, v3(-dg * 0.2 + wv * 0.3, -L * 0.4, 0)), add(add(base, mul(rad, 4)), v3(-dg * 0.6 + wv, -L * 0.75, wv * 0.4)), add(add(base, mul(rad, 7)), v3(-dg + wv * 1.5, -L, wv * 0.8))];
    const wd = 2.6 + hash(k * 5 + 1) * 2.6;
    const rr = ringsAlong(sp, () => 0.9, (i, n) => wd * Math.pow(1 - i / (n - 1), 0.85) + 0.35, rad);
    const m = mesh(rr, ctx, { mat: k % 3 === 0 ? RM.inner : RM.cloak, sides: 4, ow: 0.8 });
    parts.push({ d: m.d, el: m.el });
  }

  // ---------------- mantle (shoulder shawl)
  const mctl = [madd(S.neck, S.up, 3), madd(S.neck, S.up, -9), madd(S.neck, S.up, -26), madd(add(S.neck, v3(drag * 0.1, 0, 0)), S.up, -42)];
  const mpts = spline3(mctl, 5);
  const mRU = [14, 26, 29, 31], mRV = [24, 43, 47, 49];
  const mRings = ringsAlong(mpts, (i, n) => prof(mRU, i / (n - 1)), (i, n) => prof(mRV, i / (n - 1)), () => rotY(v3(1, 0, 0), cf.yaw));
  const mantle = mesh(mRings, ctx, { mat: RM.mantle, sides: 24, edge: { color: '#05040c', w: 0.15, a: 0.1 } });
  const mFolds = meshLines(mRings, [0.4, 1.0, 1.6, 2.2, 3.1, 3.8, 4.4, 5.1, 5.8], ctx, { from: 1 });
  parts.push({ d: d0 + 0.5, el: <g>{mantle.el}<path d={mFolds} fill="none" stroke="#05040c" strokeWidth={0.45} opacity={0.5} /></g> });
  const mLast = mRings[mRings.length - 1];
  for (let k = 0; k < 12; k++) {
    const th = (k / 12) * TAU + 0.1;
    const base = add(mLast.c, add(mul(mLast.u, mLast.ru * 0.97 * Math.cos(th)), mul(mLast.v, mLast.rv * 0.97 * Math.sin(th))));
    const rad = norm(add(mul(mLast.u, Math.cos(th) / mLast.ru), mul(mLast.v, Math.sin(th) / mLast.rv)));
    const L = 14 + hash(k * 11 + 9) * 16;
    const wv = Math.sin(fr * 0.11 + k * 2.1) * 1.6;
    const sp = [base, add(base, v3(wv * 0.3, -L * 0.5, 0)), add(add(base, mul(rad, 3)), v3(-pose.gv * 0.5 + wv, -L, wv * 0.5))];
    const rr = ringsAlong(sp, () => 0.8, (i, n) => (5 + hash(k) * 2.5) * Math.pow(1 - i / (n - 1), 0.8) + 0.3, rad);
    const m = mesh(rr, ctx, { mat: RM.mantle, sides: 4, ow: 0.7 });
    parts.push({ d: d0 + 0.5 + (m.d - d0) * 0.001, el: m.el });
  }

  // ---------------- bone pauldron spikes
  for (const side of [1, -1] as const) {
    const sh = side > 0 ? S.shL : S.shR;
    for (let k = 0; k < 2; k++) {
      const s = madd(add(sh, mul(S.left, side * 3 * k - side * 1)), S.up, 7);
      const out = mul(S.left, side), upv = S.up;
      const pts3 = [s, add(add(s, mul(out, 5 + k * 1.5)), mul(upv, 6 + k * 3)), add(add(s, mul(out, 8 + k * 3)), add(mul(upv, 15 + k * 6), mul(S.fwd, -4 - k * 3)))];
      const t = tube(pts3, [3, 2, 0.4], RM.bone, ctx, { sub: 3 });
      parts.push({ d: t.d + 2, el: t.el });
    }
  }

  // ---------------- arms (sleeves over bone) + hands
  const armPart = (side: 1 | -1) => {
    const sh = side > 0 ? S.shL : S.shR, el = side > 0 ? S.elL : S.elR, ha = side > 0 ? S.haL : S.haR;
    const cuff = madd(el, sub(ha, el), 0.74);
    const bone = tube([el, ha], [2.5, 2.1], RM.bone, ctx);
    const sleeve = tube([sh, el, cuff], [10, 8.4, 12], RM.cloak, ctx, { capEnd: false });
    const lining = tube([madd(el, sub(ha, el), 0.7), cuff], [11.2, 11.6], RM.inner, ctx, { capStart: false, ow: 0.4 });
    return { d: (bone.d + sleeve.d) / 2, el: <g>{bone.el}{sleeve.el}{lining.el}</g> };
  };
  const armL = armPart(1), armR = armPart(-1);
  parts.push({ d: armL.d + 1, el: armL.el }, { d: armR.d + 1, el: armR.el });

  const hand = (side: 1 | -1, ha: V3, el: V3, grip: boolean, spread: number) => {
    const out: Part[] = [];
    const fd = norm(sub(ha, el));
    const lat = mul(S.left, side);
    if (grip) {
      const ax = S.wAxis;
      const e1 = norm(sub(mul(S.wFwd, -1), mul(ax, dot(mul(S.wFwd, -1), ax))));
      const e2 = cross(ax, e1);
      const rho = 3.7;
      const palm = tube([madd(add(ha, mul(e1, rho)), ax, -5.5), madd(add(ha, mul(e1, rho)), ax, 5.5)], [3.4, 3.2], RM.bone, ctx, { ow: 0.7 });
      out.push({ d: palm.d + 1.2, el: palm.el });
      for (let k = 0; k < 4; k++) {
        const h = (k - 1.5) * 3.2;
        const fp = [-12, 70, 160, 235].map((a) => madd(add(ha, add(mul(e1, Math.cos(a * DEG) * rho), mul(e2, Math.sin(a * DEG) * rho))), ax, h));
        const t = tube(fp, [1.45, 1.3, 1.1, 0.9], RM.bone, ctx, { ow: 0.55, sub: 3 });
        out.push({ d: t.d + 2.2, el: t.el });
      }
      const th = [-30, -110, -190].map((a) => madd(add(ha, add(mul(e1, Math.cos(a * DEG) * rho), mul(e2, Math.sin(a * DEG) * rho))), ax, -5.8 + (a / -190) * 2.5));
      const tt = tube(th, [1.7, 1.4, 1.0], RM.bone, ctx, { ow: 0.55 });
      out.push({ d: tt.d + 2.2, el: tt.el });
    } else {
      const dn = v3(0, -1, 0);
      const palm = tube([madd(ha, fd, -2), madd(ha, fd, 6.5)], [3.2, 3.6], RM.bone, ctx, { ow: 0.7 });
      out.push({ d: palm.d + 1.2, el: palm.el });
      for (let k = 0; k < 4; k++) {
        const off = mul(lat, (k - 1.5) * 2.2 * (1 + spread));
        const b0 = add(madd(ha, fd, 6.2), off);
        const curl = 0.35 + spread * -0.2 + k * 0.05;
        const d1 = norm(add(mul(fd, 1 - curl * 0.4), mul(dn, curl * 0.5)));
        const d2 = norm(add(mul(fd, 1 - curl), mul(dn, curl)));
        const b1 = madd(b0, d1, 4.6 - (k === 0 || k === 3 ? 0.6 : 0)), b2 = madd(b1, d2, 3.8), b3 = madd(b2, norm(add(d2, mul(dn, 0.6))), 3);
        const t = tube([b0, b1, b2, b3], [1.4, 1.2, 1.0, 0.7], RM.bone, ctx, { ow: 0.5, sub: 3 });
        out.push({ d: t.d + 2.2, el: t.el });
      }
      const tb = [madd(ha, fd, 3), add(madd(ha, fd, 7), mul(lat, -3 * 1)), add(madd(ha, fd, 9.5), add(mul(lat, -4), mul(dn, 2)))];
      const t = tube(tb, [1.7, 1.4, 0.9], RM.bone, ctx, { ow: 0.5 });
      out.push({ d: t.d + 2.2, el: t.el });
    }
    return out;
  };
  parts.push(...hand(-1, S.haR, S.elR, gripR, 0));
  parts.push(...hand(1, S.haL, S.elL, gripL, Math.max(0, (pose.lhx - 30) / 60)));

  // ---------------- skull + hood
  const SK = 1.2;
  const HL = (x: number, y: number, z: number) => add(S.head, euler(v3(x * SK, y * SK, z * SK), hf.yaw, hf.pitch, hf.roll));
  const HN = (x: number, y: number, z: number) => projVec(euler(norm(v3(x, y, z)), hf.yaw, hf.pitch, hf.roll), view);
  const hUp = euler(v3(0, 1, 0), hf.yaw, hf.pitch, hf.roll);
  const hFwd = euler(v3(1, 0, 0), hf.yaw, hf.pitch, hf.roll);
  const hd = P(S.head).d;
  const shiver = ex.shiver ? Math.sin(fr * 2.1) * 0.5 : 0;
  const skull: Part[] = [];
  {
    const cx = [-13, -9, -3, 3, 8, 11.5];
    const cy = [2, 3.5, 3.8, 3, 0.8, -1];
    const cu = [5, 13, 16, 15.5, 12, 6.5], cv = [4.5, 10.5, 12.5, 12, 10, 6.5];
    const cp = cx.map((x, i) => HL(x + shiver, cy[i], 0));
    const cr = ringsAlong(spline3(cp, 4), (i, n) => prof(cu, i / (n - 1)), (i, n) => prof(cv, i / (n - 1)), hUp);
    const cranium = mesh(cr, ctx, { mat: RM.bone, sides: 14, ow: 0.9, edge: { color: '#3a2d3c', w: 0.12, a: 0.25 }, capStart: true, capEnd: true });
    skull.push({ d: P(HL(-1, 3, 0)).d, el: cranium.el });
    const fx = [3, 6.5, 10, 13];
    const fy = [-5.5, -6.5, -7.2, -7.8];
    const fu = [7.5, 7, 5.6, 3.6], fv = [9, 8.4, 6.8, 4.8];
    const fp = fx.map((x, i) => HL(x, fy[i], 0));
    const fr_ = ringsAlong(spline3(fp, 3), (i, n) => prof(fu, i / (n - 1)), (i, n) => prof(fv, i / (n - 1)), hUp);
    const face = mesh(fr_, ctx, { mat: RM.bone, sides: 12, ow: 0.8, capEnd: true });
    skull.push({ d: P(HL(8, -6, 0)).d + 0.2, el: face.el });
    for (const s of [1, -1]) {
      const ck = tube([HL(5, -1.2, s * 9.2), HL(9.5, -3.4, s * 8.8), HL(12, -6.2, s * 5.8)], [1.9, 1.6, 1.1], RM.bone, ctx, { ow: 0.7 });
      skull.push({ d: ck.d + 0.4, el: ck.el });
    }
    const brow = tube([HL(8, 3.3, -10), HL(11.6, 3.7, -5), HL(12.4, 3.8, 0), HL(11.6, 3.7, 5), HL(8, 3.3, 10)], [1.4, 1.9, 2, 1.9, 1.4], RM.bone, ctx, { ow: 0.8 });
    skull.push({ d: brow.d + 0.5, el: brow.el });
    // jaw
    const ja = (ex.jaw + pose.jaw) * 24;
    const hinge = v3(-2, -8, 0);
    const J = (x: number, y: number, z: number) => {
      const r = sub(v3(x, y, z), hinge);
      const c = Math.cos(ja * DEG), s = Math.sin(ja * DEG);
      return HL(hinge.x + r.x * c + r.y * s, hinge.y - r.x * s + r.y * c, hinge.z + r.z);
    };
    for (const s of [1, -1]) {
      const rm = tube([J(-2, -7.5, s * 9), J(4, -11.5, s * 8.2), J(10, -13.6, s * 4.4), J(12.4, -13.4, s * 1.4)], [2.1, 1.9, 1.7, 1.5], RM.bone, ctx, { ow: 0.7 });
      skull.push({ d: rm.d - 0.1, el: rm.el });
    }
    // eye sockets etc. overlays
    const ov: React.ReactNode[] = [];
    const bg = P(HL(5, 0, 0));
    ov.push(<ellipse key="void" cx={bg.x} cy={bg.y} rx={0} ry={0} />);
    // nasal cavity
    const nf = HN(1, -0.1, 0).z;
    if (nf > 0.08) {
      const q = P(HL(12.9, -4.4, 0));
      ov.push(<path key="nose" d={`M${q.x} ${q.y - 2.4}C${q.x - 2.4 * nf} ${q.y - 1.8} ${q.x - 1.8 * nf} ${q.y + 1.8} ${q.x} ${q.y + 2.4}C${q.x + 1.8 * nf} ${q.y + 1.8} ${q.x + 2.4 * nf} ${q.y - 1.8} ${q.x} ${q.y - 2.4}Z`} fill="#0b0712" />);
    }
    // teeth
    const ta: React.ReactNode[] = [];
    for (let k = 0; k < 8; k++) {
      const z = (k - 3.5) * 1.3;
      const x = 12.3 - Math.abs(z) * Math.abs(z) * 0.09;
      const nrm = HN(1, 0, z * 0.25);
      if (nrm.z > 0.05) {
        const q = P(HL(x, -9.3, z));
        ta.push(<rect key={'u' + k} x={q.x - 0.55 * nrm.z - 0.2} y={q.y - 0.4} width={1.1 * nrm.z + 0.4} height={2.3} rx={0.4} fill="#efe6cf" stroke="#2b2032" strokeWidth={0.25} />);
      }
      const q2 = P(J(x - 0.2, -11.6, z));
      if (nrm.z > 0.05) ta.push(<rect key={'l' + k} x={q2.x - 0.55 * nrm.z - 0.2} y={q2.y - 2.1} width={1.1 * nrm.z + 0.4} height={2.1} rx={0.4} fill="#e6dcc2" stroke="#2b2032" strokeWidth={0.25} />);
    }
    // mouth gap shadow
    const mg = HN(1, 0, 0).z;
    if (mg > 0.05 && ja > 2) {
      const q = P(HL(11.6, -10.4, 0));
      ov.push(<ellipse key="mg" cx={q.x} cy={q.y + ja * 0.12} rx={4.2 * mg} ry={0.8 + ja * 0.14} fill="#0a0610" />);
    }
    ov.push(...ta);
    // eyes
    const cen = P(HL(10, 0, 0));
    for (const s of [1, -1] as const) {
      const nrm = HN(0.8, 0.05, s * 0.55);
      const f = nrm.z;
      if (f < 0.07) continue;
      const q = P(HL(10.9, 0.9, s * 5.3));
      const inward = Math.sign(cen.x - q.x) || 1;
      const ang = inward * ex.slant * 20;
      const sz = ex.size * (1 - p.damage * 0.15) * SK;
      const flick = ex.flick ? Math.sin(fr * 1.7 + s) * 0.18 * ex.flick : 0;
      const gl = p.lighting.glow * ex.glow * (1 + flick) * (1 - (s > 0 ? 0 : p.damage * 0.4));
      const rx = 3.6 * SK * Math.max(0.3, f), ry = 4.4 * SK;
      ov.push(
        <g key={'eye' + s} transform={`translate(${q.x} ${q.y}) rotate(${ang})`}>
          <ellipse rx={rx + 0.5} ry={ry + 0.5} fill="#2b1f30" />
          <ellipse rx={rx} ry={ry} fill="#050309" />
          <Glow id={`${ctx.uid}eg${s}`} x={0} y={0} r={8.5 * Math.max(0.5, sz) * gl * Math.max(0.5, f)} color={ex.eye} a={0.85} />
          <path d={`M${-1.7 * f * sz} ${1.6 * sz}Q${-2.2 * f * sz} ${-0.8 * sz} 0 ${-(4 + 2.4 * Math.sin(fr * 0.55 + s * 2) * (0.5 + gl * 0.3)) * sz}Q${2.2 * f * sz} ${-0.8 * sz} ${1.7 * f * sz} ${1.6 * sz}Q0 ${3.1 * sz} ${-1.7 * f * sz} ${1.6 * sz}Z`} fill={ex.eye} opacity={0.95} />
          <ellipse cx={0} cy={0.6 * sz} rx={0.9 * f * sz + 0.2} ry={1.5 * sz} fill="#ffffff" opacity={0.95} />
        </g>,
      );
    }
    // damage cracks
    if (dmg > 0.2) {
      const cr1 = [HL(9, 12, -2), HL(10.5, 9, -1), HL(11.6, 7, -3.2), HL(12, 5.4, -2.2)].map(P);
      const cr2 = [HL(5, 14.5, 4), HL(7, 11.5, 5), HL(6.2, 9, 7)].map(P);
      const nf2 = HN(1, 0.6, 0).z;
      if (nf2 > 0.05) ov.push(<path key="cr" d={pathOf(cr1) + pathOf(cr2)} stroke="#1c1220" strokeWidth={0.55} fill="none" opacity={Math.min(1, dmg * 1.6)} strokeLinecap="round" />);
    }
    skull.push({ d: hd + 80, el: <g>{ov}</g> });
  }
  // dark hood interior behind the skull
  const voidP = P(HL(2, 0, 0));
  parts.push({ d: hd - 0.5, el: <ellipse cx={voidP.x} cy={voidP.y} rx={19 * Math.max(0.45, Math.abs(view.ca) * 0.55 + 0.45)} ry={22} fill="#06040c" transform={`rotate(${(hf.roll + hf.pitch * 0.4) * -0.5} ${voidP.x} ${voidP.y})`} /> });
  parts.push({ d: hd - 0.2, el: <Layered parts={skull} /> });

  // hood
  const hoodC: V3[] = ([[-7, -14], [-6, -6], [-6, 4], [-7.5, 13], [-12, 21], [-21, 26]] as [number, number][]).map(([x, y]) => HL(x, y, 0));
  const hoodP = spline3(hoodC, 3);
  const hRU = [21, 25, 26, 24, 15, 2], hRV = [21, 23.5, 24, 22, 14, 2];
  const hoodRings = ringsAlong(hoodP, (i, n) => prof(hRU, i / (n - 1)), (i, n) => prof(hRV, i / (n - 1)), hFwd);
  const nH = hoodRings.length;
  const halfW = (f: number) => lerp(78, 34, smooth(0.17, 0.8, f)) * DEG;
  const sidesH = 16;
  const isOpen = (i: number, j: number) => {
    const f = i / (nH - 1);
    if (f < 0.17 || f > 0.8) return false;
    const th = ((j + 0.5) / sidesH) * TAU;
    const a = th > Math.PI ? th - TAU : th;
    return Math.abs(a) < halfW(f);
  };
  const hood = mesh(hoodRings, ctx, { mat: RM.cloak, sides: sidesH, skip: isOpen, edge: { color: '#05040c', w: 0.2, a: 0.35 }, double: false });
  const hoodFolds = meshLines(hoodRings, [0.9, 1.5, 2.3, 3.0, 3.8, 4.7, 5.5], ctx, { from: 1 });
  const rimPts = (s: number) => hoodRings.map((r, i) => ({ r, i, f: i / (nH - 1) })).filter((q) => q.f >= 0.17 && q.f <= 0.8).map((q) => {
    const th = s * halfW(q.f);
    return add(q.r.c, add(mul(q.r.u, q.r.ru * 1.0 * Math.cos(th)), mul(q.r.v, q.r.rv * 1.0 * Math.sin(th))));
  });
  void rimPts;
  parts.push({ d: hd + 1, el: <g>{hood.el}<path d={hoodFolds} stroke="#04030a" strokeWidth={0.5} fill="none" opacity={0.5} /></g> });

  // ---------------- belt hourglass + chain
  {
    const hp = add(S.pelvis, euler(v3(4, 4, 22), pf.yaw, pf.pitch, pf.roll));
    const q = P(hp);
    const sand = 0.5 + 0.5 * Math.sin(fr * 0.03);
    parts.push({ d: P(hp).d + 6, el: (
      <g transform={`translate(${q.x} ${q.y})`}>
        <Glow id={`${ctx.uid}hg`} x={0} y={0} r={11} color={SPIRIT} a={0.5 * p.lighting.glow} />
        <path d="M-3.6 -6.5H3.6L0.6 0L3.6 6.5H-3.6L-0.6 0Z" fill="#b6fff0" fillOpacity={0.3} stroke="#d9c58f" strokeWidth={0.8} strokeLinejoin="round" />
        <path d={`M-2.6 ${-5.5 + sand * 2}H2.6L0 ${-1}Z`} fill={SPIRIT} opacity={0.9} />
        <path d="M-3 5.5H3L0 1.5Z" fill={SPIRIT} opacity={0.9} />
        <rect x={-4.4} y={-7.6} width={8.8} height={1.6} rx={0.7} fill="#6a5130" stroke="#1d1206" strokeWidth={0.4} />
        <rect x={-4.4} y={6} width={8.8} height={1.6} rx={0.7} fill="#6a5130" stroke="#1d1206" strokeWidth={0.4} />
      </g>
    ) });
  }

  // ---------------- scythe
  let scythe: ReaperBuild['scythe'] = null;
  if (hasWeapon) {
    const a = S.wAxis, f = S.wFwd, lat = S.wLat, b0 = S.wButt;
    const at = (s: number) => madd(b0, a, s);
    const shaft = tube([at(-7), at(40), at(120), at(SCYTHE_LEN)], [1.6, 2.6, 2.6, 2.4], RM.wood, ctx, { sub: 1, ow: 0.8 });
    const wraps = [[118, 134], [168, 178], [28, 36]].map(([s0, s1], i) => tube([at(s0), at(s1)], [3.3, 3.3], i === 2 ? RM.gold : RM.bone, ctx, { ow: 0.6 }));
    const spike = tube([at(-18), at(-2)], [0.4, 2.8], RM.steel, ctx, { ow: 0.6 });
    const collar = tube([at(SCYTHE_LEN - 8), at(SCYTHE_LEN + 7)], [4.4, 5.2], RM.gold, ctx, { ow: 0.7 });
    const finial = tube([at(SCYTHE_LEN + 6), at(SCYTHE_LEN + 22)], [2.8, 0.3], RM.gold, ctx, { ow: 0.6 });
    const prong = (sgn: number) => tube([at(SCYTHE_LEN - 2), add(madd(at(SCYTHE_LEN + 6), lat, sgn * 7), mul(f, -4)), add(madd(at(SCYTHE_LEN + 17), lat, sgn * 9), mul(f, -9))], [1.8, 1.4, 0.3], RM.gold, ctx, { ow: 0.6, sub: 3 });
    const skullOrn = mesh(ringsAlong([madd(at(SCYTHE_LEN + 1), f, -2), madd(at(SCYTHE_LEN + 4), f, -2)], () => 4.2, () => 3.6, f), ctx, { mat: RM.bone, sides: 8, capStart: true, capEnd: true, ow: 0.7 });
    const shaftD = P(at(100)).d;
    parts.push({ d: shaftD, el: <g>{spike.el}{shaft.el}{wraps.map((w, i) => <g key={i}>{w.el}</g>)}</g> });
    // blade
    const T = at(SCYTHE_LEN + 2);
    const Rb = 108;
    const arc: V3[] = [];
    const NB = 12;
    for (let i = 0; i <= NB; i++) {
      const th = (i / NB) * 1.85;
      arc.push(add(T, add(mul(f, Rb * Math.sin(th) * 0.98), mul(a, Rb * 0.2 * Math.sin(th) - Rb * 0.62 * (1 - Math.cos(th))))));
    }
    const bRings: Ring[] = arc.map((c, i) => {
      const t = norm(sub(arc[Math.min(NB, i + 1)], arc[Math.max(0, i - 1)]));
      const u = norm(cross(lat, t));
      const s = i / NB;
      const wdt = 2.4 + 8.2 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 0.82 + 0.1)), 0.8) * Math.pow(1 - s, 0.55) + (1 - s) * 0.4;
      return { c: add(c, mul(u, wdt * 0.2)), u, v: lat, ru: wdt, rv: 0.85 };
    });
    bRings[NB].ru = 0.3;
    const blade = mesh(bRings, ctx, {
      mat: RM.steel, sides: 6, ow: 0.9, capStart: true,
      faceMat: (_i, j) => (j === 2 || j === 3 ? RM.edge : j === 0 || j === 5 ? RM.cloak : null),
    });
    const edgePts = bRings.map((r) => add(r.c, mul(r.u, -r.ru)));
    const edgeS = edgePts.map(P);
    const runeGlyphs: React.ReactNode[] = [];
    for (let k = 0; k < 6; k++) {
      const i = 2 + k * 1.5;
      const r = bRings[Math.floor(i)];
      for (const sg of [1, -1]) {
        const nrm = projVec(mul(lat, sg), view).z;
        if (nrm < 0.15) continue;
        const c = add(r.c, mul(lat, sg * (r.rv + 0.15)));
        const q1 = P(madd(c, r.u, r.ru * 0.35)), q2 = P(madd(c, r.u, -r.ru * 0.35));
        const q3 = P(madd(madd(c, r.u, r.ru * (k % 2 ? 0.1 : -0.1)), norm(sub(arc[Math.min(NB, Math.floor(i) + 1)], arc[Math.floor(i)])), 2.4));
        runeGlyphs.push(<path key={`${k}${sg}`} d={pathOf([q1, q2]) + pathOf([{ x: (q1.x + q2.x) / 2, y: (q1.y + q2.y) / 2 }, q3])} stroke={SPIRIT} strokeWidth={0.55} fill="none" strokeLinecap="round" opacity={0.9 * p.lighting.glow} />);
      }
    }
    const bladeD = P(arc[6]).d;
    parts.push({
      d: bladeD, el: (
        <g>
          {blade.el}
          <path d={pathOf(edgeS)} stroke={SPIRIT} strokeWidth={4.2} fill="none" opacity={0.18 * p.lighting.glow} strokeLinecap="round" strokeLinejoin="round" />
          <path d={pathOf(edgeS)} stroke="#e9fff9" strokeWidth={0.9} fill="none" opacity={0.85} strokeLinecap="round" strokeLinejoin="round" />
          {runeGlyphs}
        </g>
      ),
    });
    parts.push({ d: P(T).d + 1, el: <g>{prong(1).el}{prong(-1).el}{finial.el}{skullOrn.el}{collar.el}</g> });
    // tattered ribbons from collar
    for (let k = 0; k < 2; k++) {
      const base = at(SCYTHE_LEN - 6);
      const wv = Math.sin(fr * 0.12 + k * 2) * 3, dir = k ? 1 : -1;
      const rp = [base, add(base, v3(-pose.gv * 0.6 + wv * 0.4, -12, dir * 2)), add(base, v3(-pose.gv * 1.4 + wv, -26 - k * 6, dir * 4 + wv * 0.4)), add(base, v3(-pose.gv * 2.4 + wv * 1.6, -40 - k * 8, dir * 6))];
      const rr = ringsAlong(rp, () => 0.6, (i, n) => 3.2 * (1 - i / (n - 1)) + 0.3, f);
      const m = mesh(rr, ctx, { mat: RM.inner, sides: 4, ow: 0.6 });
      parts.push({ d: shaftD + 0.1, el: m.el });
    }
    scythe = { top: T, tip: arc[NB], mid: arc[6], base: arc[2] };
  }

  // ---------------- mist & ground glow
  const mist: React.ReactNode[] = [];
  for (let k = 0; k < 5; k++) {
    const x = hemP.x + (hash(k * 3 + 1) - 0.5) * 70 + Math.sin(fr * 0.04 + k) * 8;
    const z = hemP.z + (hash(k * 3 + 2) - 0.5) * 60;
    const q = P(v3(x, 4 + hash(k) * 10 + Math.sin(fr * 0.06 + k * 2) * 3, z));
    mist.push(<Glow key={k} id={`${ctx.uid}m${k}`} x={q.x} y={q.y} r={26 + hash(k + 9) * 14} color="#58e8d4" inner="#bffcf2" a={0.16 * p.lighting.glow} />);
  }
  parts.push({ d: d0 - 900, el: <g>{mist}</g> });

  // ---------------- sockets + rig
  const sk: Socket[] = [];
  const addS = (id: string, kind: Socket['kind'], v: V3) => { const q = P(v); sk.push({ id, kind, x: q.x, y: q.y, depth: q.d }); };
  addS('groundAnchor', 'ground', v3(0, 0, 0));
  addS('handR', 'weapon-contact', S.haR); addS('handL', 'effect', S.haL);
  addS('eyeL', 'effect', HL(11, 1, 5.3)); addS('eyeR', 'effect', HL(11, 1, -5.3));
  addS('chestCore', 'body', S.chest); addS('hem', 'effect', hemP);
  if (scythe) { addS('scytheButt', 'weapon-contact', S.wButt); addS('bladeBase', 'weapon-contact', scythe.base); addS('bladeMid', 'weapon-contact', scythe.mid); addS('bladeTip', 'weapon-contact', scythe.tip); addS('bladeTop', 'effect', scythe.top); }
  const seg = (a: V3, b: V3): [number, number, number, number] => { const A = P(a), B = P(b); return [A.x, A.y, B.x, B.y]; };
  const rig = {
    bones: [seg(S.pelvis, S.chest), seg(S.chest, S.neck), seg(S.neck, S.head), seg(S.shL, S.elL), seg(S.elL, S.haL), seg(S.shR, S.elR), seg(S.elR, S.haR), seg(S.hipL, S.kneeL), seg(S.kneeL, S.ankL), seg(S.hipR, S.kneeR), seg(S.kneeR, S.ankR), seg(S.shL, S.shR), seg(S.hipL, S.hipR),
      ...(hasWeapon ? [seg(S.wButt, S.wTip(SCYTHE_LEN))] : [])],
    joints: [S.pelvis, S.chest, S.neck, S.head, S.shL, S.shR, S.elL, S.elR, S.haL, S.haR, S.hipL, S.hipR, S.kneeL, S.kneeR, S.ankL, S.ankR].map((v) => { const q = P(v); return [q.x, q.y] as [number, number]; }),
  };
  void tr; void len;
  return { parts, S, sockets: sk, rig, pose, ctx, scythe };
}

export function renderReaper(p: ResolvedProps): RenderOutput {
  const pose = reaperPose(p);
  const b = buildReaper(p, pose);
  const vfx = reaperVfx(p, b);
  const ghost = pose.ghost ?? 1;
  const hover = pose.hover;
  const gp = proj(v3(pose.rx, 0, pose.rz), b.ctx.view);
  return {
    node: (
      <g>
        {vfx.back}
        <g opacity={ghost}>
          {vfx.ghosts}
          <Layered parts={b.parts} />
        </g>
        {vfx.front}
      </g>
    ),
    sockets: b.sockets, rig: b.rig, ground: { rx: 46 - hover * 0.6, ry: 10 - hover * 0.1 + 0 * gp.x },
  };
}
