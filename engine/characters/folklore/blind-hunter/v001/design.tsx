// The Blind Hunter v001 — construction: blindfolded swordsman in layered black travelling clothes, silver sword, bells.
import React from 'react';
import { DEG, V3, add, ap, clamp, cross, hash, lerp, mul, norm, sub } from '../../core/math';
import { M } from '../../core/scene';
import { Dims, Skel, WFrame, makeRest } from '../../core/humanoid';
import { BodySpec, FaceStyle, HeadModel, chainPts, drawBody, drawFace, drawHeadBase, hairCap, hairLock, skinMat, skirt } from '../../core/body';
import type { DrawCtx } from '../../core/types';

export const D: Dims = { thigh: 78, shin: 76, ankle: 9, foot: 36, hipW: 13.5, sp1: 25, sp2: 31, sp3: 31, neck: 14, headC: 15, shW: 22.5, shY: 8, upper: 56, fore: 54, hand: 17.5, toeOut: 10 };
export const REST = makeRest(D, { lfx: 15, rfx: -15, lfz: 4, rfz: -8, ry: -6, hp: 1, lhx: 25, lhy: 146, lhz: 16, rhx: 14, rhy: 156, rhz: 25, wp: 8, wy: 0 });
export const SHEATH = { pos: [20, 2, 14] as V3, dir: [0.05, -0.15, -1] as V3 };

const TUNIC = M('#20212c', { hi: '#3c4259', sh: '#0e0f16', o: '#06060a' });
const COAT = M('#2c2f3d', { hi: '#51597a', sh: '#14161f', o: '#07080c' });
const TROUSER = M('#262731', { hi: '#454a60', sh: '#101118', o: '#06060a' });
const OBI = M('#4d2a32', { hi: '#8a4a58', sh: '#26131a', o: '#12080b' });
const LEATHER = M('#503e30', { hi: '#86694e', sh: '#2a1f18', o: '#150f0b' });
const WRAP = M('#4d4236', { hi: '#7a6a56', sh: '#2a231b', o: '#120e0a' });
const BOOT = M('#33261c', { hi: '#6a5240', sh: '#170f0a', o: '#0a0605' });
export const SILVER = M('#c3cad6', { hi: '#f4f7fc', sh: '#69738a', o: '#262c3a' });
const LACQ = M('#16161d', { hi: '#444a62', sh: '#08080c', o: '#030305' });
const HANDLE_A = M('#15151c', { hi: '#3a3d52', sh: '#08080c' });
const HANDLE_B = M('#6b7488', { hi: '#a9b2c4', sh: '#3a4252' });
const CLOTH = M('#2c2b37', { hi: '#52516a', sh: '#14131b', o: '#060509' });
const SCARF = M('#575c6e', { hi: '#8b92aa', sh: '#2e3240', o: '#12141c' });
export const SKIN = skinMat('#c99f82', { sh: '#92686a', o: '#4d2b2f' });
const HAIR = M('#17171f', { hi: '#454c6e', sh: '#07070b', o: '#030305' });
const STREAK = M('#c9cfdb', { hi: '#ffffff', sh: '#808aa0', o: '#3a4152' });

const FACE: FaceStyle = {
  skin: SKIN, rx: 15.8, ry: 20.6, rz: 17.6, chinW: 0.62, jawFwd: 1.4,
  eyePhi: 25, eyeT: -0.02, eyeW: 5, eyeH: 4, tilt: 0.5, iris: ['#222', '#444'], irisR: 3, sclera: '#ddd', lash: '#111', lashW: 1,
  brow: { c: '#15121a', w: 1.9, len: 10.5, t: 0.34, phi: 24 }, lips: '#8a4c4a', mouthT: -0.6, mouthW: 4.9, noseLen: 3.5, noEyes: true,
};
const BODY: BodySpec = {
  skin: SKIN,
  torso: { mat: TUNIC, rx: [17.4, 15.6, 15.6, 17.6, 20, 22.6, 9.8], rz: [12.4, 10.8, 10.6, 12.6, 12.2, 9.8, 7.2], seg: 18 },
  neck: 6, shoulder: { r: 8, mat: COAT },
  arm: { mat: COAT, u0: 8.2, u1: 7, f0: 6.8, f1: 5.4, cuffT: 0.88, cuffMat: LEATHER, wide: { flare: 1.95, sag: 15 }, hand: SKIN, handScale: 1.05 },
  leg: { th0: 10.6, th1: 7.8, sh0: 6.8, sh1: 4.8, mat: TROUSER, lower: WRAP, lowerT: 0.3, shoe: BOOT, shoeW: 11, shoeH: 4.2, heel: 0 },
};

export function sheathFrame(sk: Skel): WFrame {
  const a = norm(ap(sk.P, SHEATH.dir));
  const n = norm(cross(a, [0, 1, 0]));
  return { o: add(sk.hips, ap(sk.P, SHEATH.pos)), u: a, v: cross(n, a), n };
}
const frameP = (F: WFrame) => (u: number, v: number, w: number): V3 => add(add(add(F.o, mul(F.u, u)), mul(F.v, v)), mul(F.n, w));
const curv = (u: number) => 3.6 * Math.pow(Math.max(0, u - 8) / 112, 2);

function drawHilt(c: DrawCtx, F: WFrame) {
  const { sc } = c;
  const P = frameP(F);
  const m = (await_m(F));
  const rings = Array.from({ length: 9 }, (_, i) => { const u = -25 + i * 3.9; return { c: P(u, 0, 0), m, rx: 2.5 - (i === 0 ? 0.3 : 0), rz: 1.9 }; });
  sc.lathe(rings, { mat: HANDLE_A, bands: rings.slice(1).map((_, i) => (i % 2 ? HANDLE_B : HANDLE_A)), seg: 8, bias: 2.2, ow: 0.9 });
  sc.blob(P(-26.5, 0, 0), 3, SILVER, { bias: 2.5, ow: 0.8 });
  // tsuba: perforated silver guard disc
  const disc: V3[] = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return P(8, Math.cos(a) * 7, Math.sin(a) * 6.2); });
  sc.poly(disc, SILVER, { n: F.u, twoSided: true, ow: 1.1, bias: 2.4 });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; sc.blob(P(8.2, Math.cos(a) * 4.2, Math.sin(a) * 3.6), 0.95, M('#1a1d28'), { bias: 2.6, ow: 0.2 }); }
  sc.blob(P(8, 0, 0), 2.4, SILVER, { bias: 2.7, ow: 0.5 });
}
function await_m(F: WFrame) { return fromColsLocal(F); }
import { fromCols } from '../../core/math';
const fromColsLocal = (F: WFrame) => fromCols(F.v, F.u, F.n); // local x=v, y=axis, z=n

function drawScabbard(c: DrawCtx, F: WFrame) {
  const { sc } = c;
  const P = frameP(F);
  const m = fromCols(F.v, F.u, F.n);
  const at = (u: number, rx: number, rz: number) => ({ c: P(u, 0, 0), m, rx, rz });
  sc.lathe([at(9, 4.8, 3.1), at(13, 3.9, 2.6), at(60, 3.7, 2.5), at(112, 3.5, 2.3), at(124, 2.6, 1.8)], { mat: LACQ, bands: [SILVER, LACQ, LACQ, LACQ], seg: 10, bias: 1.5, ow: 0.9 });
  sc.blob(P(123, 0, 0), 2.6, SILVER, { bias: 1.9, ow: 0.7 });
  sc.stroke3([P(20, -2.8, 2.2), P(110, -2.6, 2)], '#5b6384', 0.9, { bias: 1.8, opacity: 0.8 });
}
function drawBlade(c: DrawCtx, F: WFrame) {
  const { sc } = c;
  const P = frameP(F);
  const us = [8, 20, 34, 48, 62, 76, 90, 102, 112, 120];
  const tp = (u: number) => (u < 100 ? 1 : Math.max(0.02, 1 - (u - 100) / 21));
  const E = us.map((u) => P(u, curv(u) - 2.0 * tp(u), 0));
  const S = us.map((u) => P(u, curv(u) + 2.0 * tp(u), 0));
  const Mid = us.map((u) => P(u, curv(u) + 0.35 * tp(u), 0));
  sc.poly([...S, ...E.slice().reverse()], SILVER, { n: F.n, twoSided: true, ow: 1.1, bias: 2, fill: '#8c96ae' });
  sc.poly([...Mid, ...E.slice().reverse()], SILVER, { n: F.n, twoSided: true, ow: 0.1, bias: 2.1, fill: '#e4ebf7' });
  sc.stroke3(Mid, '#ffffff', 0.7, { bias: 2.3, opacity: 0.9 });
  sc.stroke3(us.map((u, i) => P(u, curv(u) - 1.0 * tp(u) + Math.sin(i * 1.7) * 0.35, 0)), '#ffffff', 0.9, { bias: 2.3, opacity: 0.55 });
  sc.stroke3(E, '#ffffff', 1.2, { bias: 2.4, opacity: 0.85 });
  if (c.pose.glow > 0.02) sc.stroke3(E, '#9fdcff', 3.2, { bias: 1.9, opacity: c.pose.glow * 0.6 });
}
function bell(c: DrawCtx, p: V3, r = 3.2, bias = 4) {
  c.sc.blob(p, r, SILVER, { bias, ow: 0.7 });
  c.sc.blob(add(p, [0, -r * 0.55, 0]), [r * 0.55, r * 0.2], M('#20242f'), { bias: bias + 0.1, ow: 0.1 });
}

export function draw(c: DrawCtx) {
  const { sc, sk } = c;
  const H = new HeadModel(c, FACE);
  const sheath = sheathFrame(sk);
  drawBody(c, BODY);
  // ---- coat: open-front travelling coat with split hem, silver piping
  const sp = sk.spine;
  const cm = (i: number) => sp[i].m;
  const rr = (p: V3, m: typeof sk.C, rx: number, rz: number) => ({ c: p, m, rx, rz });
  const front = (_i: number, j: number) => { const a = ((j + 0.5) / 18) * 360; return a < 28 || a > 332; };
  sc.lathe([
    rr(add(sp[0].p, ap(cm(0), [0, -2, 0])), cm(0), 18.6, 13.6), rr(sp[1].p, cm(1), 17, 12.2), rr(sp[2].p, cm(2), 19.4, 14),
    rr(add(sp[3].p, ap(sk.C, [0, -10, 0])), sk.C, 22, 14), rr(add(sp[3].p, ap(sk.C, [0, -3, 0])), sk.C, 24, 11.4), rr(add(sp[3].p, ap(sk.C, [0, 3, 0])), sk.C, 10.8, 8.2),
  ], { mat: COAT, seg: 18, skip: front, twoSided: true, bias: 0.3, ow: 1 });
  const waist = add(sk.hips, ap(sk.P, [0, 7, 0]));
  skirt(c, {
    mat: COAT, top: waist, m: sk.P, rx0: 18.6, rz0: 13.6, rx1: 28, rz1: 21, drop: 108, rings: 8, seg: 28, foldN: 8, foldAmp: 0.05, lag: 5, dragK: 0.6, swayK: 0.8, hemRag: 0.03, bias: 3, margin: 2.2,
    bands: [COAT, COAT, COAT, COAT, COAT, COAT, SCARF], skipFront: (_i, a) => a < 20 || a > 340,
  });
  // ---- obi sash + knot + bells
  const bm = sp[1].m;
  const sash = [-6.5, 6.5].map((dy) => ({ c: add(sp[1].p, ap(bm, [0, dy, 0.3])), m: bm, rx: 17.4, rz: 13 }));
  sc.lathe([sash[0], { ...sash[0], rx: 17.7, rz: 13.3 }, { ...sash[1], rx: 17.7, rz: 13.3 }, sash[1]], { mat: OBI, seg: 18, bias: 3.5, ow: 0.9 });
  const knot = add(sp[1].p, ap(bm, [-10, 0, -13]));
  sc.blob(knot, [4.6, 3.8], OBI, { bias: -1 });
  for (const [k, dx] of [[0, -3], [1, 3]] as const) sc.tube(chainPts(c, knot, 'hips', 6, 7, 5, k * 3, [dx * 2, 0, -3]), [3, 3, 2.8, 2.6, 2.4, 2], OBI, { bias: -1.5 });
  // bells: two on the sash, three on the sword pommel
  const bAnch = [add(sp[1].p, ap(bm, [14, -6, 11])), add(sp[1].p, ap(bm, [-4, -6, -13]))];
  bAnch.forEach((a, i) => { const ch = chainPts(c, a, 'hips', 4, 5.5, 4 + i, i * 5, [0, 0, 0]); sc.tube(ch, 0.45, M('#8a1c2c'), { bias: 4, hl: 0, shade: false, ow: 0.2 }); bell(c, ch[ch.length - 1], 3.1, 4.2); });
  const wf = sk.weapon && c.weapon === 'drawn' ? sk.weapon : sheath;
  const hiltF = c.weapon === 'none' ? null : c.weapon === 'drawn' && sk.weapon ? sk.weapon : sheath;
  const joint = c.weapon === 'drawn' ? 'wrR' : 'hips';
  if (hiltF) {
    const P0 = frameP(hiltF);
    for (let i = 0; i < 3; i++) {
      const ch = chainPts(c, P0(-24, 0, 0), joint, 4 + (i % 2), 5.2 + i * 0.5, 4 + i * 1.5, i * 4 + 1, [(i - 1) * 3, 0, 0]);
      sc.tube(ch, 0.5, M('#8a1c2c'), { bias: 4, hl: 0, shade: false, ow: 0.2 });
      bell(c, ch[ch.length - 1], 3.4, 4.5);
    }
  }
  void wf;
  // ---- shoulder pauldron (left), chest strap + scroll case on the back
  const pl = add(sk.shL, ap(sk.C, [2, 3, 0]));
  sc.blob(pl, [11.5, 8], LEATHER, { bias: 1.5, ow: 1.1 });
  for (let i = 0; i < 3; i++) sc.blob(add(pl, ap(sk.C, [-5 + i * 5, 3 - Math.abs(i - 1) * 1.2, 6])), 1.2, SILVER, { bias: 1.7, ow: 0.3 });
  sc.limb(add(sk.top, ap(sk.C, [-14, -16, -15])), add(sp[0].p, ap(sk.P, [10, 8, -16])), 4.4, 4.4, LEATHER, { bias: -2, seg: 8, hint: ap(sk.C, [0, 0, -1]) });
  sc.blob(add(sk.top, ap(sk.C, [-14, -16, -15])), 4.6, SILVER, { bias: -1.8, ow: 0.6 });
  // standing collar + scarf with trailing tail
  const cb = add(sk.top, ap(sk.C, [0, -3, -1]));
  const cr = (h: number, rx: number, rz: number) => ({ c: add(cb, ap(sk.C, [0, h, 0])), m: sk.C, rx, rz });
  sc.lathe([cr(0, 11, 9.4), cr(6, 11.6, 9.8), cr(11, 12.6, 10.6)], { mat: SCARF, seg: 16, bias: 2, twoSided: true, skip: (_i, j) => { const a = ((j + 0.5) / 16) * 360; return a < 36 || a > 324; } });
  const sa = add(sk.top, ap(sk.C, [-9, 0, -8]));
  sc.tube(chainPts(c, sa, 'top', 9, 8.5, 6, 11, [-4, 0, -3]), [4, 4.4, 4.4, 4.2, 4, 3.6, 3.2, 2.6, 1.6], SCARF, { bias: -1.2 });
  // chest crossover collar lines (decal)
  sc.decal(add(sp[2].p, ap(sk.C, [0, 7, 12.8])), ap(sk.C, [1, 0, 0]), ap(sk.C, [0, -1, 0]), ap(sk.C, [0, 0, 1]), (
    <g strokeLinecap="round" fill="none">
      <path d="M-7,-27 L2,-2 L5,18" stroke="#9aa5ba" strokeWidth={0.8} opacity={0.8} />
      <path d="M7,-27 L-2,-4 L-4,16" stroke="#9aa5ba" strokeWidth={0.8} opacity={0.8} />
      <path d="M-5,-27 L3,-2 M5,-27 L-1,-6" stroke="#07080c" strokeWidth={1.6} />
      {[3, 12].map((y) => <circle key={y} cx={2} cy={y} r={1.5} fill="#b5bccb" stroke="#262c3a" strokeWidth={0.5} />)}
    </g>
  ), { bias: 1.0 });
  // ---- head: blindfold, scar, hair
  drawHeadBase(c, H);
  drawFace(c, H);
  {
    const ph = Array.from({ length: 29 }, (_, i) => -180 + i * 12.5);
    const U = H.curve(ph, ph.map((p) => 0.2 + 0.03 * Math.cos((p * Math.PI) / 180)), 1.5);
    const Lo = H.curve(ph, ph.map((p) => -0.2 + 0.1 * Math.cos(((p + 180) * Math.PI) / 180) * 0), 1.5);
    sc.band(U.pts, Lo.pts, U.normals, CLOTH, { bias: 14, ow: 1 });
    const cen = H.curve(ph, ph.map(() => 0.0), 1.7);
    sc.stroke3(cen.pts, '#9aa5ba', 0.6, { normals: cen.normals, bias: 14.2, dash: '2 2.4', cap: 'butt', opacity: 0.85 });
    const folds = H.curve(ph, ph.map(() => 0.1), 1.65);
    sc.stroke3(folds.pts, '#07060a', 0.5, { normals: folds.normals, bias: 14.2, opacity: 0.6 });
    const k = H.pt(205, 0.0, 3.2);
    sc.blob(k, [3.6, 3], CLOTH, { bias: -1 });
    for (const [i, dx] of [[0, -5], [1, 4]] as const) sc.tube(chainPts(c, k, 'head', 6, 8, 6, 20 + i * 3, [dx, 0, -4]), [2.7, 2.6, 2.4, 2.2, 1.9, 1.2], CLOTH, { bias: -1.4 });
    const sf = H.frame(34, -0.34, 0.4);
    sc.decal(sf.o, sf.tu, sf.tv, sf.n, <g strokeLinecap="round" fill="none"><path d="M-3.5,-5 L3.5,5.5" stroke="#9c4a4e" strokeWidth={1.1} />{[-2, 0.2, 2.4].map((t, i) => <path key={i} d={`M${t - 1.4},${t * 1.5 + 0.6} l2.8,-1.6`} stroke="#5c2a30" strokeWidth={0.6} />)}</g>, { bias: 1.6 });
    if (c.damage > 0.15) { const f2 = H.frame(-30, -0.4, 0.4); sc.decal(f2.o, f2.tu, f2.tv, f2.n, <ellipse rx={5} ry={3.4} fill="#6a3a62" opacity={c.damage * 0.6} />, { bias: 1.6 }); }
  }
  hairCap(c, H, HAIR, { front: 38 });
  for (let k = 0; k < 14; k++) hairLock(c, H, { phi: 96 + k * 12, t: 0.6 - (k % 3) * 0.12, len: 30 + hash(k * 2.1) * 16, w: 5, mat: HAIR, n: 6, follow: 0.5, seed: k, bias: -3, ho: 1.5, off: 1.3 });
  for (const s of [1, -1]) {
    hairLock(c, H, { phi: s * 62, t: 0.62, len: 42, w: 4.6, mat: HAIR, n: 7, follow: 0.45, seed: 30 + s, bias: 10, ho: 3, side: s * 1 });
    hairLock(c, H, { phi: s * 14, t: 0.94, len: 40, w: 3.8, mat: s > 0 ? STREAK : HAIR, n: 6, follow: 0.9, side: s * 6, dt: 0.1, seed: 40 + s, bias: 19, off: 1.9, gw: 0.3, hug: true });
    hairLock(c, H, { phi: s * 28, t: 0.88, len: 36, w: 3.4, mat: HAIR, n: 6, follow: 0.9, side: s * 5, dt: 0.1, seed: 44 + s, bias: 19, off: 1.8, gw: 0.3, hug: true });
  }
  const tail = hairLock(c, H, { phi: 180, t: 0.3, len: 100, w: 7.2, mat: HAIR, n: 11, follow: 0.18, seed: 77, bias: -4, lag: 7, sway: 2, ho: 2, off: 1.4, gw: 0.9, ow: 0.1 });
  sc.blob(tail[3], 3.2, M('#8a1c2c'), { bias: -3.5, ow: 0.5 });
  // ---- sword
  if (c.weapon !== 'none') {
    drawScabbard(c, sheath);
    if (c.weapon === 'drawn' && sk.weapon) { drawHilt(c, sk.weapon); drawBlade(c, sk.weapon); }
    else drawHilt(c, sheath);
  }
}
export const _ = { DEG, clamp, lerp, sub };
