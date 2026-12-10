// Thầy pháp v001 — construction: Vietnamese-inspired spiritual practitioner. Layered ritual garments, prayer beads,
// hanging talismans, peach-wood ritual sword with bronze coins. Original design.
import React from 'react';
import { V3, add, ap, cross, fromCols, hash, lerp, mul, norm } from '../../core/math';
import { M } from '../../core/scene';
import { Dims, Skel, WFrame, makeRest } from '../../core/humanoid';
import { BodySpec, FaceStyle, HeadModel, chainPts, drawBody, drawFace, drawHeadBase, hairLock, skinMat, skirt } from '../../core/body';
import { glyphD } from '../../core/vfx';
import type { DrawCtx } from '../../core/types';

export const D: Dims = { thigh: 76, shin: 74, ankle: 9, foot: 35, hipW: 13.5, sp1: 25, sp2: 30, sp3: 30, neck: 14, headC: 15, shW: 22, shY: 8, upper: 55, fore: 53, hand: 17.5, toeOut: 12 };
export const REST = makeRest(D, { ry: -4, lfx: 16, rfx: -16, lfz: 4, rfz: -6, lhx: 12, lhy: 192, lhz: 28, lhc: 0.62, lhs: 0, rhx: -26, rhy: 128, rhz: 16, wp: -34, wy: 8, wr: 0, hp: 2 });
export const SHEATH = { pos: [-20, 3, -6] as V3, dir: [-0.05, -0.32, -1] as V3 };

const ROBE = M('#2a3963', { hi: '#506aa6', sh: '#131b36', o: '#080c1a' });
const VEST = M('#5b2b29', { hi: '#94493f', sh: '#2c1213', o: '#140708' });
const TRIM = M('#d0a24a', { hi: '#f4d98a', sh: '#7a5a22', o: '#3c2a0e' });
const CREAM = M('#d8cfb6', { hi: '#f2ead4', sh: '#8f866f', o: '#3a3426' });
const SASH = M('#a8302a', { hi: '#e0584a', sh: '#561411', o: '#2a0807' });
const TROUSER = M('#d0c7ae', { hi: '#f0e8d0', sh: '#8a8068', o: '#38321f' });
const SHOE = M('#1d1a22', { hi: '#4a4658', sh: '#0b0a0e', o: '#050407' });
const TURBAN = M('#1a1820', { hi: '#4a4860', sh: '#09080c', o: '#030304' });
const WOOD = M('#7b3f2b', { hi: '#c4744a', sh: '#3c1b12', o: '#1a0a06' });
const BRONZE = M('#b58a46', { hi: '#ecc87a', sh: '#6a4a1e', o: '#2e1e0a' });
const PAPER = '#e9d27a';
const BEAD = M('#6d3d22', { hi: '#a8683c', sh: '#321a0e', o: '#160b05' });
export const SKIN = skinMat('#bb8d69', { sh: '#845a44', o: '#45281f' });

const FACE: FaceStyle = {
  skin: SKIN, rx: 15.8, ry: 20.8, rz: 17.6, chinW: 0.58, jawFwd: 1.3,
  eyePhi: 25, eyeT: -0.02, eyeW: 5, eyeH: 3.7, tilt: 0.3, iris: ['#2b1b12', '#7a5632'], irisR: 2.9, sclera: '#e8dfd2', lash: '#1b1210', lashW: 1.15, lidShadow: '#7a4a34',
  brow: { c: '#1c1411', w: 2.1, len: 10.8, t: 0.33, phi: 24 }, lips: '#8a4a40', mouthT: -0.6, mouthW: 4.6, noseLen: 3.6,
};
const BODY: BodySpec = {
  skin: SKIN,
  torso: { mat: ROBE, rx: [17, 15.4, 15.2, 17.2, 19.8, 22, 9.4], rz: [12.2, 10.8, 10.6, 12.4, 12, 9.6, 7], seg: 18 },
  neck: 5.8, shoulder: { r: 8.2, mat: ROBE },
  arm: { mat: ROBE, u0: 8, u1: 7, f0: 6.8, f1: 5.4, cuffT: 0.9, cuffMat: CREAM, wide: { flare: 1.7, sag: 12 }, hand: SKIN, handScale: 1.05 },
  leg: { th0: 10.2, th1: 7.8, sh0: 6.8, sh1: 5.4, mat: TROUSER, lower: CREAM, lowerT: 0.5, shoe: SHOE, shoeW: 10, shoeH: 3.8, heel: 0 },
};

export function sheathFrame(sk: Skel): WFrame {
  const a = norm(ap(sk.P, SHEATH.dir));
  const n = norm(cross(a, [0, 1, 0]));
  return { o: add(sk.hips, ap(sk.P, SHEATH.pos)), u: a, v: cross(n, a), n };
}
const pf = (F: WFrame) => (u: number, v: number, w: number): V3 => add(add(add(F.o, mul(F.u, u)), mul(F.v, v)), mul(F.n, w));

function talisman(c: DrawCtx, p: V3, seed: number, s = 1, bias = 5) {
  const B = c.sk.B;
  const tu = ap(B, [1, 0, 0]), tv: V3 = [0, -1, 0], n = ap(B, [0, 0, 1]);
  const inner = (
    <g>
      <rect x={-5.5 * s} y={0} width={11 * s} height={26 * s} fill={PAPER} stroke="#7a2418" strokeWidth={0.9} />
      <rect x={-4 * s} y={2 * s} width={8 * s} height={22 * s} fill="none" stroke="#b02a1c" strokeWidth={0.5} />
      <path d={glyphD(seed, 5 * s)} transform={`translate(0 ${13 * s}) scale(0.9 1.7)`} fill="none" stroke="#b02a1c" strokeWidth={0.8} strokeLinecap="round" />
    </g>
  );
  c.sc.decal(p, tu, tv, n, inner, { bias, minFacing: -1 });
  c.sc.decal(p, mul(tu, -1), tv, mul(n, -1), inner, { bias });
}

export function drawSword(c: DrawCtx, F: WFrame, blade: boolean) {
  const { sc } = c;
  const P = pf(F), m = fromCols(F.v, F.u, F.n);
  const rings = Array.from({ length: 8 }, (_, i) => ({ c: P(-22 + i * 4, 0, 0), m, rx: 2.4, rz: 2.0 }));
  sc.lathe(rings, { mat: SASH, bands: rings.slice(1).map((_, i) => (i % 2 ? SASH : TRIM)), seg: 8, bias: 2.2, ow: 0.8 });
  sc.blob(P(-23, 0, 0), 3, BRONZE, { bias: 2.5 });
  sc.poly(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283; return P(7, Math.cos(a) * 6.6, Math.sin(a) * 3.4); }), BRONZE, { n: F.u, twoSided: true, ow: 1, bias: 2.4 });
  // tassel
  const ta = P(-24, 0, 0);
  sc.tube(chainPts(c, ta, c.weapon === 'drawn' ? 'wrR' : 'hips', 6, 5.5, 5, 7, [0, 0, 0]), [2.4, 2.2, 2.2, 3, 3.6, 2.2], SASH, { bias: 3 });
  if (!blade) return;
  const us = [8, 24, 44, 64, 82, 96, 106];
  const half = (u: number) => (u < 90 ? 4.1 + 0.6 * Math.sin(((u - 8) / 82) * 3.1) : Math.max(0.1, 4.6 * (1 - (u - 90) / 18)));
  const E = us.map((u) => P(u, -half(u), 0)), S = us.map((u) => P(u, half(u), 0));
  sc.poly([...S, ...E.slice().reverse()], WOOD, { n: F.n, twoSided: true, ow: 1.2, bias: 2 });
  sc.poly([...us.map((u) => P(u, 0.6, 0)), ...E.slice().reverse()], WOOD, { n: F.n, twoSided: true, ow: 0.1, bias: 2.1, fill: '#a35a38' });
  sc.stroke3(us.map((u) => P(u, 0.6, 0)), '#e0a070', 0.7, { bias: 2.3, opacity: 0.8 });
  // carved ritual notches
  for (let i = 0; i < 6; i++) sc.stroke3([P(20 + i * 12, -2.2, 0), P(23 + i * 12, 2.4, 0)], '#2a120a', 0.9, { bias: 2.35 });
  // three bronze coins strung with red thread
  for (let i = 0; i < 3; i++) { const q = P(30 + i * 16, 0, 0.8); sc.blob(q, 3, BRONZE, { bias: 3.2, ow: 0.7 }); sc.blob(q, 0.9, M('#2a1a0a'), { bias: 3.3, ow: 0.2 }); }
  // glow when empowered
  if (c.pose.glow > 0.02) sc.stroke3(us.map((u) => P(u, 0, 0)), '#ffd870', 3.4, { bias: 1.9, opacity: c.pose.glow * 0.7 });
}

export function draw(c: DrawCtx) {
  const { sc, sk, pose } = c;
  const H = new HeadModel(c, FACE);
  const sp = sk.spine;
  const sheath = sheathFrame(sk);
  drawBody(c, BODY);
  // ---- long robe skirt with gold hem and open front flaps
  skirt(c, {
    mat: ROBE, top: add(sk.hips, ap(sk.P, [0, 6, 0])), m: sk.P, rx0: 17.6, rz0: 12.8, rx1: 26, rz1: 20, drop: 104, rings: 8, seg: 28, foldN: 8, foldAmp: 0.055, lag: 5, dragK: 0.65, swayK: 0.9, bias: 3, margin: 2.2,
    bands: [ROBE, ROBE, ROBE, ROBE, ROBE, ROBE, TRIM, TRIM], skipFront: (_i, a) => a < 9 || a > 351,
  });
  // sleeveless vest over the robe (cross-collar), with gold trim
  const cm = (i: number) => sp[i].m;
  const rr = (p: V3, m: typeof sk.C, rx: number, rz: number) => ({ c: p, m, rx, rz });
  sc.lathe([
    rr(add(sp[0].p, ap(cm(0), [0, -4, 0])), cm(0), 18.4, 13.4), rr(sp[1].p, cm(1), 16.8, 12), rr(sp[2].p, cm(2), 18.6, 13.4), rr(add(sp[3].p, ap(sk.C, [0, -10, 0])), sk.C, 21.2, 13.4), rr(add(sp[3].p, ap(sk.C, [0, -3, 0])), sk.C, 22.6, 11),
  ], { mat: VEST, bands: [VEST, VEST, VEST, VEST], seg: 18, bias: 0.4, ow: 1, twoSided: true, skip: (_i, j) => { const a = ((j + 0.5) / 18) * 360; return a < 22 || a > 338; } });
  // sash + knot + hanging talismans & coin string
  const bm = sp[1].m;
  const ring = (dy: number, r: number) => ({ c: add(sp[1].p, ap(bm, [0, dy, 0.3])), m: bm, rx: 17.4 * r, rz: 13 * r });
  sc.lathe([ring(-6, 1), ring(-6, 1.02), ring(6, 1.02), ring(6, 1)], { mat: SASH, seg: 18, bias: 3.5, ow: 0.9 });
  const kn = add(sp[1].p, ap(bm, [-12, 0, 11]));
  sc.blob(kn, [4.6, 3.8], SASH, { bias: 4.5 });
  for (const [k, dx] of [[0, -3], [1, 3]] as const) sc.tube(chainPts(c, kn, 'hips', 6, 7.5, 5, k * 2, [dx * 2, 0, 3]), [3, 3, 2.8, 2.6, 2.4, 2], SASH, { bias: 4.4 });
  [[add(sp[1].p, ap(bm, [13, -6, 9])), 3, 0.9], [add(sp[1].p, ap(bm, [4, -6, 13])), 11, 1], [add(sp[1].p, ap(bm, [-4, -6, 13])), 17, 0.85]].forEach(([a, seed, sc2], i) => {
    const ch = chainPts(c, a as V3, 'hips', 4, 5, 4 + i, i * 3, [0, 0, 0]);
    sc.tube(ch, 0.4, M('#a8302a'), { bias: 4.6, hl: 0, shade: false, ow: 0.15 });
    talisman(c, ch[ch.length - 1], seed as number, sc2 as number, 4.8);
  });
  // chest emblem (bát quái medallion) + inner collar
  sc.decal(add(sp[2].p, ap(sk.C, [0, 7, 12.8])), ap(sk.C, [1, 0, 0]), ap(sk.C, [0, -1, 0]), ap(sk.C, [0, 0, 1]), (
    <g strokeLinecap="round" fill="none">
      <path d="M-6,-27 L0,-9 L6,-27" stroke="#f2ead4" strokeWidth={2.6} />
      <path d="M-5,-27 L0,-12 L5,-27" stroke="#0b0b12" strokeWidth={0.5} opacity={0.5} />
      <circle cx={0} cy={6} r={7.2} fill="#7a2018" stroke="#d0a24a" strokeWidth={1.1} />
      <path d="M0,-1 a3.6,3.6 0 0 1 0,7.2 a3.6,3.6 0 0 0 0,7.2 a7.2,7.2 0 0 1 0,-14.4z" fill="#d0a24a" stroke="none" />
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.283; return <path key={i} d={`M${(Math.cos(a) * 9.8).toFixed(1)},${(6 + Math.sin(a) * 9.8).toFixed(1)}l${(Math.cos(a) * 2.6).toFixed(1)},${(Math.sin(a) * 2.6).toFixed(1)}`} stroke="#d0a24a" strokeWidth={1.2} />; })}
      <path d="M-9,26 h18" stroke="#d0a24a" strokeWidth={1} opacity={0.8} />
    </g>
  ), { bias: 1.2 });
  // prayer beads (chuỗi hạt) draped over the chest
  for (let i = 0; i < 17; i++) {
    const f = i / 16, x = (f - 0.5) * 2 * 10.5;
    const q = add(sk.top, ap(sk.C, [x, -2 - (1 - Math.pow(2 * f - 1, 2)) * 26, 7.8 + (1 - Math.abs(2 * f - 1)) * 5.2]));
    sc.blob(q, 2.1 + (i === 8 ? 1 : 0), BEAD, { bias: 4, ow: 0.5 });
  }
  // ---- head
  drawHeadBase(c, H);
  drawFace(c, H);
  {
    const f = H.frame(0, -0.5, 0.5);
    sc.decal(f.o, f.tu, f.tv, f.n, <g><path d="M-9.2,-2.4 Q-4.6,-6.4 0,-2.2 Q4.6,-6.4 9.2,-2.4 Q6,1.6 0,-0.4 Q-6,1.6 -9.2,-2.4Z" fill="#1d1716" stroke="#0c0807" strokeWidth={0.4} /><path d="M-8.4,-2.4 Q-4.6,-5 -0.6,-2.6" stroke="#4a403c" strokeWidth={0.4} fill="none" /></g>, { bias: 1.9 });
    const w = H.frame(0, 0.42, 0.3);
    sc.decal(w.o, w.tu, w.tv, w.n, <g><circle cx={0} cy={0} r={1.5} fill="#c2321f" /><path d="M-9,-6 q9,-3 18,0 M-8,-10 q8,-2.6 16,0" stroke="#7a4a36" strokeWidth={0.5} fill="none" opacity={0.6} /></g>, { bias: 1.7 });
    const nl = H.frame(0, -0.45, 0.3);
    sc.decal(nl.o, nl.tu, nl.tv, nl.n, <path d="M-12,-4 q-2,6 1,12 M12,-4 q2,6 -1,12" stroke="#7a4a36" strokeWidth={0.6} fill="none" opacity={0.6} />, { bias: 1.6 });
    const ch = H.pt(0, -0.93, 1.2);
    sc.tube([ch, add(ch, [0, -5, 2]), add(ch, [0, -12, 1.5]), add(ch, [0, -19, 0.5])], [3.4, 3, 2.2, 1], M('#2b2829', { hi: '#8a8a94', sh: '#111012' }), { bias: 3, hl: 0.5 });
    if (c.damage > 0.15) { const b = H.frame(-30, 0.1, 0.4); sc.decal(b.o, b.tu, b.tv, b.n, <path d="M-3,-6 q2,6 -1,14" stroke="#8a1a1a" strokeWidth={1.2} fill="none" opacity={c.damage} />, { bias: 1.8 }); }
  }
  // black wrapped headcloth with a vermilion band + knot
  {
    const lv = [0.48, 0.6, 0.74, 0.88, 0.97, 1.02];
    const rings = lv.map((t) => { const cc = Math.sqrt(Math.max(0.02, 1 - Math.min(t, 0.999) ** 2)); return { c: add(sk.head, ap(sk.Hf, [0, FACE.ry * Math.min(t, 1) + 1.2, 0.4 - (t - 0.5) * 1.2])), m: sk.Hf, rx: FACE.rx * cc * 1.1 + 1.6, rz: FACE.rz * cc * 1.1 + 1.6 }; });
    sc.lathe(rings, { mat: TURBAN, bands: [SASH, TURBAN, TURBAN, TURBAN, TURBAN], seg: 26, bias: 12, ow: 1.1, k: (i, a) => 1 + 0.035 * Math.sin(a * 5 + i * 1.3) });
    const top = add(sk.head, ap(sk.Hf, [0, FACE.ry + 4, -2]));
    sc.blob(top, [8, 7], TURBAN, { bias: 12.5 });
    sc.tube([add(top, ap(sk.Hf, [-5, 4, 0])), add(top, ap(sk.Hf, [4, 7, -1]))], 1.1, BRONZE, { bias: 13, hl: 0.5, shade: false, ow: 0.3 });
    const kn = H.pt(200, 0.5, 2);
    sc.blob(kn, 3.4, TURBAN, { bias: -1 });
    for (const [i, dx] of [[0, -3], [1, 4]] as const) sc.tube(chainPts(c, kn, 'head', 5, 8, 6, 14 + i, [dx, 0, -3]), [3, 3, 2.6, 2.2, 1.2], TURBAN, { bias: -1.5 });
    const pin = H.frame(0, 0.52, 2.8);
    sc.decal(pin.o, pin.tu, pin.tv, pin.n, <g><circle r={3} fill="#d0a24a" stroke="#3c2a0e" strokeWidth={0.5} /><path d="M-1.8,-1 h3.6 M-1.8,1 h3.6" stroke="#7a2018" strokeWidth={0.5} /></g>, { bias: 13 });
    for (const s of [1, -1]) hairLock(c, H, { phi: s * 80, t: 0.4, len: 16, w: 3, mat: TURBAN, n: 4, follow: 0.5, seed: 5 + s, bias: 11, ho: 2 });
  }
  // ---- sword
  if (c.weapon !== 'none') {
    if (c.weapon === 'drawn' && sk.weapon) drawSword(c, sk.weapon, true);
    else drawSword(c, sheath, true);
  }
  void pose; void hash; void lerp;
}
