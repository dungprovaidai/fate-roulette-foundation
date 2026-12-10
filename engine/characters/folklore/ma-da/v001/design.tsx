// Ma Da v001 — construction: Vietnamese drowned spirit. Specialised floating/crawling/swimming rig (spine wave,
// water-plane cut, hair that floats with the `c3` channel), tattered clothing, drowning rope + rusted hook.
import React from 'react';
import { TAU, V3, add, ap, clamp, hash, lerp, mul, norm, sub, mix3 } from '../../core/math';
import { M } from '../../core/scene';
import { Dims, makeRest } from '../../core/humanoid';
import { BodySpec, FaceStyle, HeadModel, chainPts, drawBody, drawFace, drawHeadBase, hairCap, hairLock, skinMat, skirt } from '../../core/body';
import type { DrawCtx } from '../../core/types';

export const D: Dims = { thigh: 74, shin: 72, ankle: 8, foot: 33, hipW: 11.5, sp1: 23, sp2: 29, sp3: 29, neck: 15, headC: 15, shW: 18, shY: 7, upper: 56, fore: 55, hand: 19, toeOut: 12 };
export const REST = makeRest(D, { ry: 4, lean: 7, bend: 13, hp: 15, hr: -8, lfx: 8, rfx: -8, rfz: -6, lfy: 0, lhx: 22, lhy: 112, lhz: 14, rhx: -22, rhy: 112, rhz: 16, lhc: 0.4, rhc: 0.4, lhs: 0.6, rhs: 0.6, lpe: 0.4, rpe: 0.4, c3: 0.35, wind: 0.3, wp: -85 });

export const SKIN = skinMat('#9db3bf', { sh: '#667f93', o: '#233546' });
const RAG = M('#66756c', { hi: '#94a493', sh: '#36423c', o: '#141d1a' });
const RAGD = M('#5d685f', { hi: '#8a9688', sh: '#2f3935', o: '#131b19' });
const HAIR = M('#0d151b', { hi: '#34566a', sh: '#04080b', o: '#010305' });
const WEED = M('#2a4332', { hi: '#5d8a62', sh: '#12221a', o: '#08120d' });
const ROPE = M('#76704f', { hi: '#a9a278', sh: '#3a3623', o: '#1a170e' });
const IRON = M('#6e4b36', { hi: '#a8785a', sh: '#34211a', o: '#150d09' });
const DROP = M('#bfe6ff', { hi: '#ffffff', sh: '#6aa6cc', o: '#356a8a' });

const FACE: FaceStyle = {
  skin: SKIN, rx: 14.6, ry: 20.6, rz: 16.6, chinW: 0.46, jawFwd: 1.2,
  eyePhi: 25, eyeT: -0.02, eyeW: 5.8, eyeH: 5.2, tilt: -0.6, iris: ['#cfe6f2', '#ffffff'], irisR: 3.4, sclera: '#0a0f16', lash: '#05080c', lashW: 1.0, lidShadow: '#1d3144',
  brow: { c: '#0c141a', w: 1.1, len: 8.6, t: 0.33, phi: 24 }, lips: '#4d6f90', mouthT: -0.6, mouthW: 4.4, noseLen: 2.9, hollow: true,
};
const BODY: BodySpec = {
  skin: SKIN,
  torso: { mat: RAG, rx: [12.8, 11.2, 10.8, 12.4, 14, 15.8, 7.2], rz: [9, 7.8, 7.6, 8.8, 8.4, 7, 5.6], seg: 16, k: (_i, a) => 1 + 0.05 * Math.sin(a * 5) },
  neck: 4.4, shoulder: { r: 6.2, mat: RAG },
  arm: { mat: RAG, u0: 5.4, u1: 4.6, f0: 4.4, f1: 3.7, hand: SKIN, nail: '#16242e', handScale: 1.18, bare: true },
  leg: { th0: 8.2, th1: 5.8, sh0: 4.8, sh1: 3.5, mat: RAGD, lower: SKIN, lowerT: 0.4, shoe: null, shoeW: 0, shoeH: 0 },
};
export function drip(c: DrawCtx, p: V3, ph: number, r = 1.3) {
  const k = ((c.t * 0.9 + ph * 23) % 46) / 46;
  c.sc.blob(add(p, [0, -k * k * 52, 0]), r * (1 - k * 0.4), DROP, { bias: 6, ow: 0.3 });
}

export function draw(c: DrawCtx) {
  const { sc, sk, pose } = c;
  const H = new HeadModel(c, FACE);
  const sub0 = pose.c3; // underwater float amount
  drawBody(c, BODY);
  // bare feet
  for (const [h, t] of [[sk.heelL, sk.toeL], [sk.heelR, sk.toeR]] as [V3, V3][]) {
    sc.limb(add(h, [0, 3, 0]), add(t, [0, 1.5, 0]), 3.8, 2.3, SKIN, { bias: 0.4, seg: 7, hint: [0, 1, 0] });
    for (let i = 0; i < 3; i++) sc.blob(add(t, [(i - 1) * 2, 0.6, 0.4]), 1.2, SKIN, { bias: 0.5, ow: 0.4 });
  }
  // ---- tattered skirt: ragged strips, heavy drag, floats on `c3`
  const waist = add(sk.hips, ap(sk.P, [0, 5, 0]));
  skirt(c, {
    mat: RAG, top: waist, m: sk.P, rx0: 13.6, rz0: 9.6, rx1: 22, rz1: 16, drop: 96, rings: 8, seg: 24, foldN: 11, foldAmp: 0.12, lag: 6, dragK: 0.9, swayK: 1.6 + sub0 * 2, hemRag: 0.3, bias: 3, margin: 1.6,
    bands: [RAG, RAG, RAG, RAG, RAGD, RAGD, RAGD], skipFront: (i, a) => i >= 5 && Math.floor(a / 15) % 3 === 0,
  });
  // sash rope + seaweed strands from shoulders and waist
  const sp = sk.spine;
  const bm = sp[1].m;
  sc.lathe([-2.5, 2.5].map((dy) => ({ c: add(sp[1].p, ap(bm, [0, dy, 0])), m: bm, rx: 13.6, rz: 9.8 })), { mat: ROPE, seg: 14, bias: 3.4, ow: 0.8 });
  const sw: [V3, number, number][] = [[sk.shL, 1, 0], [sk.shR, -1, 3], [add(sp[1].p, ap(bm, [9, 0, 6])), 1, 6], [add(sp[1].p, ap(bm, [-8, 0, -8])), -1, 9]];
  sw.forEach(([a, s, ph], i) => sc.tube(chainPts(c, add(a, [0, 2, s * -2]), i < 2 ? 'top' : 'hips', 9, 10, 6 + i, ph, [s * 6 * (1 + sub0 * 2), 4 * sub0, -3]), [2.6, 3, 3.2, 3, 2.8, 2.4, 2, 1.5, 0.8], WEED, { bias: i % 2 ? -2 : 4 }));
  // ---- head
  drawHeadBase(c, H);
  for (const s of [1, -1]) { const f = H.frame(s * 25, -0.03, 0.2); sc.decal(f.o, f.tu, f.tv, f.n, <ellipse cx={0.3} cy={0.5} rx={8.4} ry={7.4} fill="#13273a" opacity={0.6} />, { bias: 1.2 }); }
  drawFace(c, H);
  { // vein web + blue lips + mouth water
    const f = H.frame(-16, 0.18, 0.3);
    c.sc.decal(f.o, f.tu, f.tv, f.n, <g stroke="#3d5f86" strokeWidth={0.5} fill="none" opacity={0.7}><path d="M0,-8 q3,6 -1,12 q-3,5 2,10 M2,0 q5,2 8,8 M-3,6 q-5,1 -8,6" /></g>, { bias: 1.7 });
    const m = H.frame(0, -0.78, 0.4);
    if (c.face.mouth > 0.1) c.sc.decal(m.o, m.tu, m.tv, m.n, <path d={`M-1.4,${2 + c.face.mouth * 4} q1.4,${14 + (c.t * 1.2) % 8} 2.8,0`} fill="#9fd6f6" opacity={0.7} />, { bias: 1.8 });
  }
  hairCap(c, H, HAIR, { front: 38 });
  const fl = 1 - 0.82 * sub0;
  for (let k = 0; k < 20; k++) {
    const phi = 88 + k * (184 / 19);
    hairLock(c, H, { phi, t: 0.62 - (k % 5) * 0.08, len: 150 + hash(k * 1.7) * 80, w: 4.6 + (k % 3) * 0.8, mat: HAIR, n: 13, follow: 0.28, seed: k, gw: fl, ow: 0.1 + sub0 * 0.7, bias: -6, sway: 1 + sub0 * 4, lag: 6 + (k % 4), off: 1.4 });
  }
  for (const s of [1, -1]) {
    for (let k = 0; k < 2; k++) hairLock(c, H, { phi: s * (48 + k * 9), t: 0.8 - k * 0.08, len: 140 + k * 20, w: 4, mat: HAIR, n: 12, follow: 0.3, side: s * 1.5, seed: 50 + k + s * 6, bias: 18, gw: fl, ow: 0.3 + sub0 * 0.5, ho: 4.5 + k * 0.6, sway: 1 + sub0 * 3 });
  }
  // plastered locks across the face
  hairLock(c, H, { phi: -10, t: 0.95, len: 130, w: 3.6, mat: HAIR, n: 10, follow: 0.8, dt: 0.12, side: 7, seed: 91, bias: 19, off: 1.9, hug: true, gw: fl });
  // dripping water
  [add(sk.head, ap(sk.Hf, [0, -22, 14])), sk.wrL, sk.wrR, add(sk.hips, ap(sk.P, [10, -10, 8]))].forEach((p, i) => drip(c, p, i * 0.31 + 0.1));
  // ---- drowning rope with rusted hook
  if (c.weapon === 'drawn' && sk.weapon) {
    const W = sk.weapon;
    const hang = chainPts(c, W.o, 'wrR', 12, 11, 5, 3, [0, 0, 0]);
    const pts: V3[] = hang.map((p, i) => {
      const straight: V3 = add(add(W.o, mul(W.u, i * 12.4)), mul(W.v, Math.sin(c.t * 0.25 + i * 0.7) * 3 * (i / 11)));
      return mix3(p, straight, clamp(pose.wo));
    }).map((p, i) => { const q: V3 = [p[0] + Math.sin(i * 0.9 + c.t * 0.05) * 3.5 * (i / 11) * (1 - clamp(pose.wo)), Math.max(2.5, p[1]), p[2] + (i > 7 ? (i - 7) * 4 * (1 - clamp(pose.wo)) : 0)]; return q; });
    sc.tube(pts, 2.1, ROPE, { bias: 5, hl: 0.6 });
    const e = pts[pts.length - 1], d = norm(sub(e, pts[pts.length - 2])), side = norm([-d[1], d[0], 0]);
    sc.tube([e, add(e, mul(d, 8)), add(e, add(mul(d, 15), mul(side, 4))), add(e, add(mul(d, 18), mul(side, 11))), add(e, add(mul(d, 12), mul(side, 15)))], [2, 2, 1.8, 1.4, 0.6], IRON, { bias: 5.2, hl: 0.4 });
    sc.tube([add(e, mul(d, 8)), add(e, add(mul(d, 15), mul(side, -4))), add(e, add(mul(d, 18), mul(side, -11))), add(e, add(mul(d, 12), mul(side, -15)))], [1.8, 1.6, 1.3, 0.6], IRON, { bias: 5.2, hl: 0.4 });
  }
  void TAU; void lerp;
}
