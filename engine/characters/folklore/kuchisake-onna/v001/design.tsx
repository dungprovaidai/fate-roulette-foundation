// Kuchisake-onna v001 — construction: proportions, materials, coat, mask, hair, cursed scissors.
import React from 'react';
import { DEG, V3, add, ap, clamp, hash, lerp, mul, norm, sub } from '../../core/math';
import { M, Mat } from '../../core/scene';
import { Dims, WFrame, makeRest } from '../../core/humanoid';
import { BodySpec, FaceStyle, HeadModel, drawBody, drawFace, drawHeadBase, hairCap, hairLock, skinMat, skirt, chainPts } from '../../core/body';
import type { DrawCtx } from '../../core/types';

export const D: Dims = { thigh: 82, shin: 80, ankle: 9, foot: 37, hipW: 12.5, sp1: 24, sp2: 30, sp3: 30, neck: 13, headC: 15, shW: 19, shY: 8, upper: 54, fore: 52, hand: 17, toeOut: 8 };
export const REST = makeRest(D, { lfx: 11, rfx: -11, rfz: -5, hp: 5, hr: 4, lhx: 24, lhy: 132, rhx: -25, rhy: 128, rhz: 9, wp: -50, wy: 12, wr: 90 });

export const SKIN = skinMat('#eadfdc', { sh: '#baa6bd', o: '#52395a' });
export const HAIR = M('#0b0912', { hi: '#2a2850', sh: '#05040a', o: '#020106' });
export const COAT = M('#b6a692', { hi: '#d9cbb4', sh: '#7b6e69', o: '#3a2d37' });
const COAT_DK = M('#948572', { hi: '#b3a28a', sh: '#5e5254', o: '#33262f' });
const LINING = M('#3b1727', { hi: '#6a2a44', sh: '#1d0a14', o: '#12060c' });
const BELT = M('#6c5646', { hi: '#9a7c62', sh: '#3e2f2c', o: '#241a1a' });
export const BRASS = M('#c9a55a', { hi: '#f6e3a0', sh: '#7c5a2c', o: '#3c2410' });
const STOCK = M('#1c1822', { hi: '#47455e', sh: '#0b090f', o: '#050308' });
const SHOE = M('#2a101d', { hi: '#74304a', sh: '#12060c', o: '#07030a' });
const MASK = M('#e3dcd3', { hi: '#f7f2ea', sh: '#a89ca4', o: '#4a3847', flat: true });
const HORN = M('#2c2024', { hi: '#6b5a5e', sh: '#120c0e', o: '#07040a' });
export const STEEL = M('#aab2c2', { hi: '#dfe7f5', sh: '#59627a', o: '#1b2030' });

const FACE: FaceStyle = {
  skin: SKIN, rx: 15.2, ry: 21, rz: 17.4, chinW: 0.5, jawFwd: 1.6,
  eyePhi: 25, eyeT: -0.02, eyeW: 5.3, eyeH: 4.3, tilt: 1.5, iris: ['#2a1f30', '#7b4a66'], irisR: 3.1, sclera: '#efe8ea', lash: '#0a0610', lashW: 1.25, lidShadow: '#7a3d62',
  brow: { c: '#0e0914', w: 1.35, len: 9.4, t: 0.3, phi: 25 }, lips: '#7c2a3c', mouthT: -0.6, mouthW: 4.8, noseLen: 3.3, noMouth: true,
};

const BODY: BodySpec = {
  skin: SKIN,
  torso: { mat: COAT, rx: [17.4, 15.4, 14.6, 16.2, 17.8, 19.6, 8.6], rz: [12.4, 10.9, 10.2, 12.2, 11.6, 9.2, 6.6], zc: [0, 0, 0, 1.8, 1, 0, 0], seg: 18 },
  neck: 5.4,
  shoulder: { r: 8.3, mat: COAT },
  arm: { mat: COAT, u0: 7.4, u1: 6.2, f0: 6, f1: 5, cuffT: 0.88, cuffMat: COAT_DK, hand: SKIN, nail: '#5b1022', handScale: 1.05 },
  leg: { th0: 9.2, th1: 6.9, sh0: 5.9, sh1: 3.9, mat: STOCK, shoe: SHOE, shoeW: 8.6, shoeH: 3.4, heel: 6, toeCap: SHOE },
};

export function drawScissors(c: DrawCtx, W: WFrame, open: number, glow: number, bias = 0) {
  const { sc } = c;
  const U0 = 24, th = open * 30 * DEG;
  const P = (u: number, v: number, w: number): V3 => add(add(add(W.o, mul(W.u, u)), mul(W.v, v)), mul(W.n, w));
  const T = (s: number, u: number, v: number): [number, number] => {
    const du = u - U0, vv = s * v, a = s * th;
    return [U0 + du * Math.cos(a) - vv * Math.sin(a), du * Math.sin(a) + vv * Math.cos(a)];
  };
  const blade = [[10, 0], [10, 5.4], [U0 + 12, 8.8], [U0 + 56, 8], [U0 + 100, 4.6], [U0 + 124, 1.0], [U0 + 128, 0]];
  const sides: [number, number][] = [[-1, -1.7], [1, 1.7]];
  for (const [s, w] of sides) {
    const wn = mul(W.n, s);
    const pt = (u: number, v: number, ww = w) => { const [a, b] = T(s, u, v); return P(a, b, ww); };
    // blade
    sc.poly(blade.map(([u, v]) => pt(u, v)), STEEL, { n: wn, ow: 1.3, twoSided: true, bias: 2 + (s > 0 ? 0.4 : 0) + bias });
    // bevel highlight (inner edge) and spine fuller
    sc.poly([[16, 0], [16, 2.4], [U0 + 60, 3], [U0 + 120, 1.2], [U0 + 126, 0]].map(([u, v]) => pt(u, v, w + s * 0.2)), STEEL, { n: wn, ow: 0.1, twoSided: true, fill: '#e4ecfa', bias: 2.2 + bias });
    sc.stroke3([[24, 5.2], [U0 + 40, 5.6], [U0 + 90, 3.4]].map(([u, v]) => pt(u, v, w + s * 0.3)), '#5a6479', 1.1, { bias: 2.5 + bias, opacity: 0.8 });
    // cursed rune notches along the spine (glow)
    const gl = 0.35 + glow * 0.65;
    sc.stroke3(Array.from({ length: 9 }, (_, i) => pt(U0 + 20 + i * 11, 6.2 - i * 0.28, w + s * 0.35)), '#ff4466', 1.6, { bias: 2.6 + bias, dash: '1.6 4.6', opacity: gl, cap: 'butt' });
    // shank + handle ring
    const RV = -10.5, RU = -2;
    sc.poly([[U0 + 6, 0.6], [U0 - 16, -4], [RU + 9, RV + 5], [RU + 9, RV - 4], [U0 - 12, 2.2]].map(([u, v]) => pt(u, v, w)), BRASS, { n: wn, ow: 1.2, twoSided: true, bias: 2.1 + bias });
    const ring: V3[] = Array.from({ length: 22 }, (_, i) => { const a = (i / 21) * Math.PI * 2; return pt(RU + Math.cos(a) * 14.5, RV + Math.sin(a) * 9.2, w); });
    sc.tube(ring, 2.5, BRASS, { ow: 1.0, bias: 2.2 + bias, hl: 1 });
    // red silk cord wrap on the ring
    sc.stroke3(Array.from({ length: 9 }, (_, i) => { const a = 3.4 + (i / 8) * 1.6; return pt(RU + Math.cos(a) * 14.5, RV + Math.sin(a) * 9.2, w + 0.2); }), '#a3142c', 3.4, { bias: 2.7 + bias, cap: 'butt' });
  }
  // pivot screw: antique boss with engraved cross
  sc.blob(P(U0, 0, 0), 4.6, BRASS, { bias: 3.4 + bias, ow: 1 });
  sc.blob(P(U0, 0, 0), 1.6, M('#3a2410'), { bias: 3.5 + bias, ow: 0.4 });
}

export function draw(c: DrawCtx) {
  const { sc, sk, pose, L } = c;
  const H = new HeadModel(c, FACE);
  const mask = clamp(pose.c1);
  drawBody(c, BODY);
  // ---- coat skirt: calf length, folds, leg-collision, follow-through
  const waist = add(sk.hips, ap(sk.P, [0, 6, 0]));
  skirt(c, {
    mat: COAT, top: waist, m: sk.P, rx0: 16.6, rz0: 12, rx1: 29, rz1: 22, drop: 108, rings: 8, seg: 30, foldN: 9, foldAmp: 0.05, lag: 4, dragK: 0.55,
    swayK: 0.7, hemRag: 0.05, bias: 3, margin: 2.0,
    bands: [COAT, COAT, COAT, COAT, COAT, COAT_DK],
  });
  // ---- belt with buckle + trailing tail
  const sp = sk.spine;
  const bm = sp[1].m;
  const belt = [-4.5, 4.5].map((dy) => ({ c: add(sp[1].p, ap(bm, [0, dy, 0.4])), m: bm, rx: 15.1, rz: 11.5 }));
  sc.lathe([belt[0], { ...belt[0], rx: 15.3, rz: 11.7 }, belt[1]], { mat: BELT, seg: 18, bias: 0.5, ow: 0.9 });
  sc.poly([[-5, -4], [5, -4], [5, 4], [-5, 4]].map(([x, y]) => add(add(sp[1].p, ap(bm, [x, y, 12.3])), [0, 0, 0])), BRASS, { n: ap(bm, [0, 0, 1]), ow: 1.1, bias: 3, twoSided: false });
  const tailA = add(sp[1].p, ap(bm, [-7, -1, 12.2]));
  sc.tube(chainPts(c, tailA, 'hips', 6, 7, 5, 2, [0, 0, 5]), [2.5, 2.4, 2.3, 2.2, 2.1, 1.8], BELT, { bias: 3.4 });
  // ---- popped collar (open at the front)
  const cb = add(sk.top, ap(sk.C, [0, -4, -1.5]));
  const cm = sk.C;
  const cr = (h: number, rx: number, rz: number) => ({ c: add(cb, ap(cm, [0, h, 0])), m: cm, rx, rz });
  sc.lathe([cr(0, 9.6, 8.6), cr(7, 11.5, 10.2), cr(16, 14.2, 12.4)], { mat: COAT, bands: [COAT, COAT_DK], seg: 18, twoSided: true, bias: 2.0, ow: 1.0, skip: (_i, j) => { const a = (j / 18) * 360; return a < 42 || a > 318; } });
  // ---- chest: lapels, buttons, seam (decal on the coat front)
  {
    const m = sp[2].m;
    const o = add(sp[2].p, ap(sk.C, [0, 7, 11.6]));
    const lap = '#d1c3ab';
    sc.decal(o, ap(sk.C, [1, 0, 0]), ap(sk.C, [0, -1, 0]), ap(sk.C, [0, 0, 1]), (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M0,-27 L-6.5,-21 L-1,4 L1,4 L6.5,-21Z" fill="#3b1727" stroke="#12060c" strokeWidth={0.9} />
        <path d="M-5.5,-26 L-16,-14 L-11.5,-3 L-2.5,4 L-1.5,-9Z" fill={lap} stroke="#3a2d37" strokeWidth={1.05} />
        <path d="M5.5,-26 L16,-14 L11.5,-3 L2.5,4 L1.5,-9Z" fill="#c2b49b" stroke="#3a2d37" strokeWidth={1.05} />
        <path d="M-16,-14 L-13,-12 M16,-14 L13,-12" stroke="#7b6e69" strokeWidth={0.9} />
        <path d="M2.2,4 L2.6,38" stroke="#4d4046" strokeWidth={1.1} />
        <path d="M-11,16 q5,-3 9,3 M11,14 q-4,-4 -8,3" stroke="#7b6e69" strokeWidth={0.8} fill="none" opacity={0.7} />
        {[8, 19, 30].map((y) => [-8.5, 11].map((x) => (
          <g key={x + '' + y}><circle cx={x} cy={y} r={2.2} fill="#2c2024" stroke="#07040a" strokeWidth={0.6} /><circle cx={x - 0.6} cy={y - 0.7} r={0.7} fill="#8a777c" /></g>
        )))}
      </g>
    ), { bias: 1.0 });
    void m;
  }
  // ---- head
  drawHeadBase(c, H);
  drawFace(c, H);
  drawMaskAndSmile(c, H, mask);
  drawHair(c, H);
  // damage: cut over brow + blood
  if (c.damage > 0.12) {
    const k = H.curve([-16, -17, -19, -21], [0.72, 0.5, 0.2, -0.12], 0.9);
    sc.stroke3(k.pts, '#8f1022', 1.5, { normals: k.normals, bias: 3, opacity: clamp(c.damage * 1.5) });
    const s2 = H.curve([34, 40, 48], [-0.2, -0.28, -0.35], 0.9);
    sc.stroke3(s2.pts, '#a01a2e', 0.9, { normals: s2.normals, bias: 3, opacity: clamp(c.damage * 1.5) });
  }
  // ---- cursed scissors
  if (sk.weapon && c.weapon !== 'none') drawScissors(c, sk.weapon, pose.wo, pose.glow);
}

function drawMaskAndSmile(c: DrawCtx, H: HeadModel, m: number) {
  const { sc, face: F } = c;
  const tu = lerp(-0.26, -0.9, m), tl = -0.93;
  const ph = Array.from({ length: 15 }, (_, i) => -84 + i * 12);
  const up = ph.map((p) => tu + 0.035 * Math.pow(Math.abs(p) / 84, 2) * (1 - m));
  const U = H.curve(ph, up, 1.9), Lw = H.curve(ph, ph.map(() => tl), 1.9);
  // slit grin revealed as the mask drops
  const smile = clamp(m * 1.6 - 0.2) * 1;
  if (smile > 0.02) {
    const sp = Array.from({ length: 17 }, (_, i) => -84 + i * 10.5);
    const tm = (p: number) => -0.6 + 0.4 * Math.pow(Math.abs(p) / 84, 2.0);
    const gap = 0.02 + F.mouth * 0.17 + F.special * 0.05;
    const upC = H.curve(sp, sp.map((p) => tm(p) + gap * 0.45 * (1 - Math.pow(Math.abs(p) / 84, 3))), 0.55);
    const loC = H.curve(sp, sp.map((p) => tm(p) - gap * 0.55 * (1 - Math.pow(Math.abs(p) / 84, 3))), 0.55);
    const glow = M('#000000');
    sc.band(upC.pts, loC.pts, upC.normals, glow, { fill: '#240309', bias: 3, ow: 0.5 });
    if (gap > 0.06) {
      const inU = H.curve(sp.slice(2, -2), sp.slice(2, -2).map((p) => tm(p) + gap * 0.36), 0.65);
      const inL = H.curve(sp.slice(2, -2), sp.slice(2, -2).map((p) => tm(p) + gap * 0.0), 0.65);
      sc.band(inU.pts, inL.pts, inU.normals, glow, { fill: '#f0e8de', bias: 3.2, ow: 0.3 });
    }
    sc.stroke3(upC.pts, '#6f0f22', 1.5, { normals: upC.normals, bias: 3.3, opacity: smile });
    sc.stroke3(loC.pts, '#8d1a2f', 1.7, { normals: loC.normals, bias: 3.3, opacity: smile });
    // old stitch scars at the corners + blood run
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const p0 = s * (70 + i * 3.6), tt = tm(p0);
        const a = H.pt(p0, tt + 0.07, 0.6), b = H.pt(p0, tt - 0.07, 0.6);
        sc.stroke3([a, b], '#4b0a18', 0.9, { bias: 3.4, normals: [H.frame(p0, tt, 0.6).n, H.frame(p0, tt, 0.6).n], opacity: smile });
      }
      const dr = H.curve([s * 38, s * 38, s * 39], [-0.66, -0.82, -1.0], 0.8);
      sc.stroke3(dr.pts, '#7d0d20', 1.5, { normals: dr.normals, bias: 3.3, opacity: smile * 0.9 });
    }
  }
  if (m < 0.97) {
    // the mask: aged cotton with pleats, mildew stains and cursed stitching
    sc.band(U.pts, Lw.pts, U.normals, MASK, { bias: 14, ow: 1.0 });
    for (const f of [0.34, 0.66]) {
      const pl = H.curve(ph, ph.map((_, i) => lerp(up[i], tl, f) + 0.012 * Math.sin(i)), 2.0);
      sc.stroke3(pl.pts, '#a89ca4', 0.7, { normals: pl.normals, bias: 14.2, opacity: 0.8 });
    }
    sc.stroke3(U.pts, '#8a1c30', 0.9, { normals: U.normals, bias: 14.3, dash: '1.6 2.4', cap: 'butt' });
    for (const s of [-1, 1]) {
      const e0 = H.pt(s * 84, lerp(up[0], tl, 0.3), 1.7), e1 = H.pt(s * 96, -0.04, 0.4);
      sc.tube([e0, add(e0, mul(sub(e1, e0), 0.5)), e1], 0.55, M('#d8d0c7', { o: '#6a5a66' }), { ow: 0.3, bias: 13, hl: 0, shade: false });
    }
    const f = H.frame(10, -0.64, 2.0);
    sc.decal(f.o, f.tu, f.tv, f.n, <g opacity={0.5}><path d="M-5,-2 q3,-3 7,-1 q4,2 1,6 q-4,3 -8,0z" fill="#8a4f42" /><path d="M-1,6 q2,3 4,8" stroke="#7d0d20" strokeWidth={0.9} fill="none" /></g>, { bias: 14.5 });
    void F;
  }
}

function drawHair(c: DrawCtx, H: HeadModel) {
  hairCap(c, H, HAIR, { front: 40 });
  // long straight back locks, past the hips
  for (let k = 0; k < 20; k++) {
    const phi = 96 + k * (168 / 19);
    hairLock(c, H, { phi, t: 0.62 - (k % 4) * 0.09, len: 150 + hash(k * 1.3) * 78, w: 7 + (k % 3) * 1.1, mat: HAIR, n: 11, follow: 0.34, seed: k, gw: 1, ow: 0.1, bias: -6, side: 0, off: 1.4, dt: 0.15 });
  }
  // curtain locks hanging from the temples, outside the face, over the shoulders
  for (const s of [1, -1]) {
    for (let k = 0; k < 5; k++) {
      hairLock(c, H, { phi: s * (40 + k * 7), t: 0.82 - k * 0.06, len: 150 + k * 12, w: 4.6, mat: HAIR, n: 11, follow: 0.3, side: s * 1.5, dt: 0.14, seed: 40 + k + s * 9, bias: 18, ow: 0.5, off: 1.6 + k * 0.1, lag: 6, ho: 4.5 + k * 0.6 });
    }
    for (let k = 0; k < 3; k++) {
      hairLock(c, H, { phi: s * (70 + k * 12), t: 0.5 - k * 0.1, len: 120 + k * 22, w: 6, mat: HAIR, n: 10, follow: 0.34, seed: 70 + k + s * 5, bias: 10, ow: 0.4, off: 1.4, dt: 0.12 });
    }
    // short tapered bang locks
    hairLock(c, H, { phi: s * 5, t: 0.93, len: 46, w: 3.4, mat: HAIR, n: 6, follow: 0.85, side: s * 5, dt: 0.1, seed: 90 + s, bias: 19, off: 1.9, gw: 0.4, ow: 0.1, hug: true });
    hairLock(c, H, { phi: s * 14, t: 0.9, len: 50, w: 3.3, mat: HAIR, n: 6, follow: 0.85, side: s * 4, dt: 0.1, seed: 95 + s, bias: 19, off: 1.8, gw: 0.4, ow: 0.1, hug: true });
  }
  // a single red cord woven at the nape (cursed binding)
  const a = H.pt(180, -0.35, 1.8), b = H.pt(180, -0.5, 1.8);
  c.sc.tube([a, b, add(b, [0, -16, -2]), add(b, [2, -34, -4])], 0.8, M('#a3142c'), { bias: -5, hl: 0.5 });
}
