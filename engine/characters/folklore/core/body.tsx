// Shared character construction kit: torso/limbs/hands/shoes, head + face (decals on a 3D skull), hair locks,
// cloth skirts with leg collision, hanging chains. All deterministic & stateless (secondary motion uses pose history).
import React from 'react';
import { DEG, M3, V3, add, ap, basisY, clamp, cross, fromCols, lerp, mEuler, mix3, mul, noise, norm, sub, len, dot } from './math';
import { Mat, Ring, mix, tones, pushOut, lighten, darken, Capsule } from './scene';
import type { DrawCtx, Face } from './types';

// ---------------------------------------------------------------- secondary motion helpers
/** displacement of a joint relative to `lag` frames ago (+ ground-speed drag): stateless follow-through */
export function drag(c: DrawCtx, lag: number, joint: 'head' | 'hips' | 'wrR' | 'wrL' | 'top' = 'hips'): V3 {
  const a = c.sk[joint], b = c.past(lag)[joint];
  return add(sub(b, a), mul(c.vel, -lag));
}
export const windVec = (c: DrawCtx, i: number, amp: number): V3 => [
  Math.sin(c.t * 0.09 + c.seed * 3.1 + i * 0.7) * amp, Math.sin(c.t * 0.13 + i) * amp * 0.25, Math.cos(c.t * 0.07 + c.seed + i * 0.5) * amp * 0.8,
];

// ---------------------------------------------------------------- body spec & drawing
export interface BodySpec {
  skin: Mat;
  torso: { mat: Mat; bands?: (Mat | undefined)[]; rx: number[]; rz: number[]; zc?: number[]; k?: (ring: number, a: number) => number; seg?: number };
  neck: number;
  shoulder: { r: number; mat: Mat };
  arm: { mat: Mat; u0: number; u1: number; f0: number; f1: number; cuffT?: number; cuffMat?: Mat; wide?: { flare: number; sag: number }; hand: Mat; handScale?: number; nail?: string; bare?: boolean };
  leg: { th0: number; th1: number; sh0: number; sh1: number; mat: Mat; lower?: Mat; lowerT?: number; shoe: Mat | null; shoeW: number; shoeH: number; heel?: number; toeCap?: Mat };
}
function prof(c: DrawCtx, a: V3, b: V3, pts: [number, number][], bands: Mat[], hint: V3, o: { seg?: number; bias?: number; ow?: number; deform?: (p: V3, i: number, j: number) => V3; flat?: number } = {}) {
  const dir = sub(b, a);
  const m = basisY(dir, hint);
  const rings: Ring[] = pts.map(([t, r]) => ({ c: add(a, mul(dir, t)), m, rx: r, rz: r * (o.flat ?? 1) }));
  c.sc.lathe(rings, { mat: bands[0], bands, seg: o.seg ?? 9, bias: o.bias, ow: o.ow, deform: o.deform });
}

export function drawBody(c: DrawCtx, S: BodySpec) {
  const { sc, sk } = c;
  const D = sk.D;
  // --- legs + shoes
  const sides: [number, V3, V3, V3, V3, V3, V3][] = [
    [1, sk.hipL, sk.knL, sk.anL, sk.heelL, sk.toeL, sk.fdirL],
    [-1, sk.hipR, sk.knR, sk.anR, sk.heelR, sk.toeR, sk.fdirR],
  ];
  const lg = S.leg;
  for (const [s, hip, kn, an, heel, toe, fd] of sides) {
    const hint: V3 = ap(sk.B, [0, 0, 1]);
    prof(c, hip, kn, [[0, lg.th0 * 0.9], [0.1, lg.th0], [0.5, (lg.th0 + lg.th1) / 2 * 1.03], [0.94, lg.th1], [1, lg.th1 * 0.92]], [lg.mat, lg.mat, lg.mat, lg.mat], hint, { bias: s * -0.01 });
    const lt = lg.lowerT ?? 0.6;
    const pf: [number, number][] = lg.lower
      ? [[0, lg.sh0 * 0.95], [0.18, lg.sh0 * 1.04], [0.5, (lg.sh0 + lg.sh1) / 2], [lt - 0.01, lg.sh1 * 1.08], [lt, lg.sh1 * 1.14], [0.94, lg.sh1], [1, lg.sh1 * 0.9]]
      : [[0, lg.sh0 * 0.95], [0.18, lg.sh0 * 1.04], [0.5, (lg.sh0 + lg.sh1) / 2], [0.94, lg.sh1], [1, lg.sh1 * 0.9]];
    const bn = lg.lower ? [lg.mat, lg.mat, lg.mat, lg.mat, lg.lower, lg.lower] : [lg.mat, lg.mat, lg.mat, lg.mat];
    prof(c, kn, an, pf, bn, hint, { bias: 0.01 });
    // shoe (flattened lathe heel -> toe)
    if (lg.shoe) {
      const h0 = lg.shoeH;
      const axis = sub(toe, heel);
      const m = basisY(axis, [0, 1, 0]);
      const at = (t: number, up: number): V3 => add(add(heel, mul(axis, t)), [0, up, 0]);
      const hl = lg.heel ?? 0;
      const rings: Ring[] = [
        { c: at(0, h0 * 1.0 + hl * 0.5), m, rx: lg.shoeW * 0.52, rz: h0 * 1.05 },
        { c: at(0.1, h0 * 1.0 + hl * 0.4), m, rx: lg.shoeW * 0.56, rz: h0 * 1.15 },
        { c: at(0.45, h0 * 0.9 + hl * 0.15), m, rx: lg.shoeW * 0.52, rz: h0 * 0.9 },
        { c: at(0.78, h0 * 0.62), m, rx: lg.shoeW * 0.58, rz: h0 * 0.62 },
        { c: at(1.0, h0 * 0.52), m, rx: lg.shoeW * 0.36, rz: h0 * 0.5 },
      ];
      sc.lathe(rings, { mat: lg.shoe, bands: [lg.shoe, lg.shoe, lg.shoe, lg.toeCap ?? lg.shoe], seg: 9, bias: 0.4 });
      // ankle collar joining shin to shoe
      sc.blob(add(an, [0, -D.ankle * 0.55, 0]), lg.sh1 * 0.95, lg.lower ?? lg.shoe, { bias: 0.3 });
      if (hl > 1) sc.limb(add(heel, [0, hl, 0]), add(heel, [0, 0.4, 0]), 2.2, 1.7, lg.shoe, { bias: 0.35 });
    }
    void s; void fd;
  }
  // --- torso
  const T = S.torso;
  const sp = sk.spine;
  const lerpFrame = (i: number) => sp[Math.min(i, 3)].m;
  const ringAt = (p: V3, m: M3, i: number): Ring => ({
    c: add(p, ap(m, [0, 0, T.zc?.[i] ?? 0])), m, rx: T.rx[i], rz: T.rz[i],
  });
  const rings: Ring[] = [
    ringAt(add(sp[0].p, ap(sp[0].m, [0, -D.sp1 * 0.35, 0])), sp[0].m, 0),
    ringAt(add(sp[0].p, ap(sp[0].m, [0, D.sp1 * 0.2, 0])), sp[0].m, 1),
    ringAt(sp[1].p, lerpFrame(1), 2),
    ringAt(sp[2].p, lerpFrame(2), 3),
    ringAt(add(sp[3].p, ap(sp[3].m, [0, -D.sp3 * 0.3, 0])), sk.C, 4),
    ringAt(add(sp[3].p, ap(sp[3].m, [0, -D.shY * 0.4, 0])), sk.C, 5),
    ringAt(add(sp[3].p, ap(sp[3].m, [0, D.neck * 0.25, 0])), sk.C, 6),
  ];
  sc.lathe(rings, { mat: T.mat, bands: T.bands, seg: T.seg ?? 16, k: T.k, bias: 0 });
  // neck
  sc.limb(add(sk.top, ap(sk.C, [0, -3, 0])), add(sk.neck, ap(sk.Hf, [0, 2, 0])), S.neck, S.neck * 0.88, S.skin, { bias: -0.2, seg: 8, hint: ap(sk.Hf, [0, 0, 1]) });
  // --- arms
  const A = S.arm;
  const arm = (s: number, sh: V3, el: V3, wr: V3, hold: boolean) => {
    const hint = ap(sk.C, [0, 0, -1]);
    const bias = s * -0.02 + 0.05;
    sc.blob(sh, S.shoulder.r * 0.74, S.shoulder.mat, { bias: bias - 0.2, ow: 0.6 });
    prof(c, sh, el, [[0, A.u0 * 0.9], [0.1, A.u0], [0.5, (A.u0 + A.u1) / 2 * 1.04], [0.95, A.u1], [1, A.u1 * 0.9]], [A.mat, A.mat, A.mat, A.mat], hint, { bias });
    const fdir = sub(wr, el);
    const cuff = A.bare ? 0 : (A.cuffT ?? 1);
    const fm = A.bare ? S.skin : A.mat;
    let aa = el, bb = wr, wf = 0;
    if (A.wide) {
      c.sc.limb(el, wr, A.f0 * 0.82, A.f1 * 0.92, S.skin, { bias: bias + 0.01, seg: 8, hint });
      c.sc.limb(add(el, mul(fdir, 0.58)), wr, A.f1 * 1.12, A.f1 * 0.98, A.cuffMat ?? S.skin, { bias: bias + 0.015, seg: 8, hint, bulge: 0.02 });
      // wide drooping sleeve: lower rings sag under gravity and trail behind motion
      const dg = drag(c, 4, s > 0 ? 'wrL' : 'wrR');
      const m = basisY(fdir, hint);
      const n = 6;
      const rr: Ring[] = [];
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        const base = add(el, mul(fdir, f * cuff));
        const sag: V3 = add([0, -A.wide.sag * f * f, 0], mul(dg, 0.5 * f * f));
        rr.push({ c: add(base, sag), m, rx: lerp(A.f0, A.f1 * A.wide.flare, Math.pow(f, 1.4)), rz: lerp(A.f0, A.f1 * A.wide.flare * 0.8, Math.pow(f, 1.4)) });
      }
      c.sc.lathe(rr, { mat: A.mat, seg: 10, bias: bias + 0.02, twoSided: true, k: (i, a) => 1 + (i > 1 ? 0.06 * Math.sin(a * 3 + i) : 0) });
      wf = 1;
    }
    if (!wf) {
      const f1 = A.f1;
      const pts: [number, number][] = [[0, A.f0 * 0.85], [0.08, A.f0], [0.5, (A.f0 + f1) / 2 * 1.05]];
      const bands: Mat[] = [fm, fm];
      if (!A.bare && cuff < 1) {
        pts.push([cuff - 0.04, f1 * 1.04], [cuff, f1 * 1.2], [cuff + 0.02, f1 * 0.95], [1, f1 * 0.85]);
        bands.push(fm, A.cuffMat ?? fm, S.skin, S.skin);
      } else pts.push([0.95, f1], [1, f1 * 0.9]), bands.push(fm, fm);
      prof(c, el, wr, pts, bands, hint, { bias: bias + 0.03 });
    }
    void aa; void bb;
    drawHand(c, s, el, wr, hold, A.hand, A.handScale ?? 1, A.nail, bias + 0.08);
  };
  arm(1, sk.shL, sk.elL, sk.wrL, sk.holdL);
  arm(-1, sk.shR, sk.elR, sk.wrR, sk.holdR);
}

// ---------------------------------------------------------------- hands
export function drawHand(c: DrawCtx, s: number, el: V3, wr: V3, hold: boolean, mat: Mat, scl: number, nail: string | undefined, bias: number) {
  const { sk, sc, pose } = c;
  const fd = norm(sub(wr, el));
  const curl = clamp(hold ? 0.92 : s > 0 ? pose.lhc : pose.rhc);
  const spread = s > 0 ? pose.lhs : pose.rhs;
  let m: M3;
  if (hold && sk.weapon) {
    const u = sk.weapon.u;
    let y = sub(fd, mul(u, dot(fd, u)));
    if (len(y) < 0.2) y = sk.weapon.v;
    y = norm(y);
    m = fromCols(u, y, cross(u, y));
  } else {
    m = basisY(fd, ap(sk.C, [-s, 0, 0.35]));
  }
  const k = scl * sk.D.hand / 17;
  const P = (x: number, y: number, z: number): V3 => add(wr, ap(m, [x * k, y * k, z * k]));
  // palm
  const pm = m;
  const palmRings: Ring[] = [
    { c: P(0, 0.5, 0), m: pm, rx: 3.6 * k, rz: 2.0 * k },
    { c: P(0, 4.2, 0), m: pm, rx: 4.5 * k, rz: 2.3 * k },
    { c: P(0, 8.5, 0), m: pm, rx: 4.5 * k, rz: 2.0 * k },
  ];
  sc.lathe(palmRings, { mat, seg: 8, bias: bias + 0.02, ow: 0.8 });
  const fl = [7.2, 8.4, 7.8, 6.2];
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 2.9 + (i - 1.5) * spread * 1.6;
    const a1 = (curl * 75 + (i === 0 ? 0 : 0)) * DEG, a2 = (curl * 88) * DEG;
    const base = P(x, 8.4, 0);
    const s1: V3 = [x + (i - 1.5) * spread * 1.4, 8.4 + Math.cos(a1) * fl[i] * 0.55, Math.sin(a1) * fl[i] * 0.55];
    const s2: V3 = [s1[0], s1[1] + Math.cos(a1 + a2 * 0.8) * fl[i] * 0.45, s1[2] + Math.sin(a1 + a2 * 0.8) * fl[i] * 0.45];
    const s3: V3 = [s2[0], s2[1] + Math.cos(a1 + a2) * fl[i] * 0.4, s2[2] + Math.sin(a1 + a2) * fl[i] * 0.4];
    const pts = [base, P(s1[0], s1[1], s1[2]), P(s2[0], s2[1], s2[2]), P(s3[0], s3[1], s3[2])];
    sc.tube(pts, [1.55 * k, 1.45 * k, 1.3 * k, 1.05 * k], mat, { ow: 0.6, bias: bias + 0.05, hl: 0.5, shade: false });
    if (nail && curl < 0.6) sc.blob(pts[3], 0.9 * k, { c: nail }, { bias: bias + 0.06, ow: 0.3 });
  }
  const ts = -s;
  const tb = P(ts * 3.6, 2.8, 0.4);
  const ta = (curl * 30) * DEG;
  sc.tube([tb, P(ts * (5.4 - curl * 2), 5.6, 1 + curl * 2), P(ts * (6 - curl * 3.6), 9 + Math.cos(ta) * 1.2, 2 + curl * 3.5)], [1.8 * k, 1.6 * k, 1.2 * k], mat, { ow: 0.6, bias: bias + 0.06, hl: 0.5, shade: false });
}

// ---------------------------------------------------------------- head & face
export interface FaceStyle {
  skin: Mat; rx: number; ry: number; rz: number; chinW: number; jawFwd: number;
  eyePhi: number; eyeT: number; eyeW: number; eyeH: number; tilt: number;
  iris: [string, string]; irisR: number; sclera: string; lash: string; lashW: number; lidShadow?: string;
  brow: { c: string; w: number; len: number; t: number; phi: number };
  lips: string; mouthT: number; mouthW: number; noseLen: number;
  hollow?: boolean; noEyes?: boolean; noMouth?: boolean; noNose?: boolean; earMat?: Mat;
}
export class HeadModel {
  constructor(public c: DrawCtx, public S: FaceStyle) {}
  local(phi: number, t: number, off = 0): V3 {
    const S = this.S;
    const cc = Math.sqrt(Math.max(0, 1 - t * t));
    const w = t < 0 ? lerp(1, S.chinW, Math.pow(-t, 1.3)) : 1;
    const sp = Math.sin(phi * DEG), cp = Math.cos(phi * DEG);
    const sh = t < 0 ? S.jawFwd * Math.pow(-t, 1.2) : 0;
    const x = S.rx * w * cc * sp, y = S.ry * t, z = S.rz * w * cc * cp + sh;
    const n = norm([x / (S.rx * S.rx), y / (S.ry * S.ry), (z - sh) / (S.rz * S.rz)]);
    return [x + n[0] * off, y + n[1] * off, z + n[2] * off];
  }
  pt(phi: number, t: number, off = 0): V3 { return add(this.c.sk.head, ap(this.c.sk.Hf, this.local(phi, t, off))); }
  dirW(v: V3): V3 { return ap(this.c.sk.Hf, v); }
  frame(phi: number, t: number, off = 0) {
    const o = this.pt(phi, t, off);
    const tu = norm(sub(this.pt(phi + 2, t, off), this.pt(phi - 2, t, off)));
    const tv = norm(sub(this.pt(phi, t - 0.03, off), this.pt(phi, t + 0.03, off)));
    const n = norm(cross(tv, tu));
    return { o, tu, tv, n };
  }
  curve(phis: number[], ts: number[], off = 0) {
    const pts = phis.map((p, i) => this.pt(p, ts[i], off));
    const normals = phis.map((p, i) => { const f = this.frame(p, ts[i], off); return f.n; });
    return { pts, normals };
  }
}
export const skinMat = (c: string, extra: Partial<Mat> = {}): Mat => ({ c, flat: true, ...extra });

export function drawHeadBase(c: DrawCtx, H: HeadModel) {
  const S = H.S, { sc, sk } = c;
  const lv = [0.985, 0.88, 0.7, 0.5, 0.28, 0.06, -0.15, -0.36, -0.56, -0.74, -0.88, -0.965];
  const rings: Ring[] = lv.map((t) => {
    const cc = Math.sqrt(1 - t * t);
    const w = t < 0 ? lerp(1, S.chinW, Math.pow(-t, 1.3)) : 1;
    const sh = t < 0 ? S.jawFwd * Math.pow(-t, 1.2) : 0;
    return { c: add(sk.head, ap(sk.Hf, [0, S.ry * t, sh])), m: sk.Hf, rx: S.rx * cc * w, rz: S.rz * cc * w };
  });
  sc.lathe(rings, { mat: S.skin, seg: 22, ow: 1.0, bias: 0 });
  // ears
  for (const s of [1, -1]) {
    const e = H.pt(s * 92, -0.02, 0.5);
    sc.blob(e, [2.2, 4.2], S.earMat ?? S.skin, { bias: -4.5, ow: 0.8, rot: 0 });
  }
  if (!S.noNose) {
    const a = H.pt(0, 0.06, -2), b = H.pt(0, -0.33, S.noseLen);
    const m = basisY(sub(b, a), ap(sk.Hf, [0, 1, 0]));
    const rr = (t: number, r: number): Ring => ({ c: add(a, mul(sub(b, a), t)), m, rx: r, rz: r * 0.9 });
    sc.lathe([rr(0, 1.0), rr(0.45, 1.35), rr(0.85, 2.0), rr(1, 1.3)], { mat: S.skin, seg: 8, bias: 1.2, ow: 0.7 });
  }
}

export function drawFace(c: DrawCtx, H: HeadModel) {
  const S = H.S, F = c.face, { sc } = c;
  const open = clamp(F.eye * (1 - c.blink), 0, 1.35);
  if (!S.noEyes) {
    for (const s of [1, -1]) {
      const f = H.frame(s * S.eyePhi, S.eyeT, 0.3);
      const id = `${sc.uid}-iris${s > 0 ? 'L' : 'R'}`;
      sc.decal(f.o, f.tu, f.tv, f.n, <g transform={s < 0 ? 'scale(-1 1)' : undefined}>{eyeArt(S, F, open, id, c)}</g>, { bias: 1.4 });
      const b = H.frame(s * S.brow.phi, S.brow.t, 0.4);
      sc.decal(b.o, b.tu, b.tv, b.n, <g transform={s < 0 ? 'scale(-1 1)' : undefined}>{browArt(S, F)}</g>, { bias: 1.5 });
    }
  } else {
    for (const s of [1, -1]) {
      const b = H.frame(s * S.brow.phi, S.brow.t, 0.4);
      sc.decal(b.o, b.tu, b.tv, b.n, <g transform={s < 0 ? 'scale(-1 1)' : undefined}>{browArt(S, F)}</g>, { bias: 1.5 });
    }
  }
  if (!S.noMouth) {
    const m = H.frame(0, S.mouthT, 0.3);
    sc.decal(m.o, m.tu, m.tv, m.n, mouthArt(S, F), { bias: 1.4 });
  }
  // soft nose-side shadow + cheek warmth
  if (!S.noNose) {
    const n = H.frame(0, -0.3, 0.2);
    sc.decal(n.o, n.tu, n.tv, n.n, <g opacity={0.55}><path d={`M${-S.noseLen * 0.9},${-1} q${S.noseLen * 0.5},${S.noseLen * 1.1} ${S.noseLen * 1.8},0`} stroke={tones(S.skin, c.L).sh} strokeWidth={1.1} fill="none" strokeLinecap="round" /></g>, { bias: 1.6 });
  }
}

function eyeArt(S: FaceStyle, F: Face, open: number, id: string, c: DrawCtx) {
  const w = S.eyeW, H = S.eyeH, tl = S.tilt;
  const o = clamp(open, 0, 1.35);
  const T = tones(S.skin, c.L);
  const up = -H * 1.15 * o;
  const low = H * 0.55 * Math.min(o, 1) * (1 - F.squint * 0.55) + (o > 0 ? 0.2 : 0);
  const upper = `M${-w},0.6 C${-w * 0.6},${up} ${w * 0.3},${up * 1.06} ${w},${-tl}`;
  const eyeShape = `${upper} C${w * 0.4},${low + 0.4} ${-w * 0.5},${low * 1.1} ${-w},0.6Z`;
  const bags = F.strain > 0.05 ? <path d={`M${-w * 0.8},${H * 0.55 + 0.6} Q0,${H * 1.2 + 1.4} ${w * 0.9},${H * 0.45}`} fill="none" stroke="#3a2650" strokeOpacity={F.strain * 0.45} strokeWidth={1.6} strokeLinecap="round" /> : null;
  if (o < 0.1) {
    return (
      <g>
        {bags}
        <path d={`M${-w},0.6 Q0,${H * 0.85} ${w},${-tl}`} fill="none" stroke={S.lash} strokeWidth={S.lashW * 0.95} strokeLinecap="round" />
        <path d={`M${w},${-tl} q${2.8},${-0.4} ${4.4},${-2.2}`} fill="none" stroke={S.lash} strokeWidth={S.lashW * 0.7} strokeLinecap="round" />
      </g>
    );
  }
  const ir = S.irisR, ix = F.gx * w * 0.34 - 0.4, iy = F.gy * H * 0.28 + H * 0.06;
  const cp = `${id}-c`;
  return (
    <g>
      <defs>
        <clipPath id={cp}><path d={eyeShape} /></clipPath>
        <radialGradient id={id} cx="50%" cy="58%" r="62%">
          <stop offset="0" stopColor={S.iris[1]} />
          <stop offset="0.7" stopColor={S.iris[0]} />
          <stop offset="1" stopColor={darken(S.iris[0], 0.55)} />
        </radialGradient>
      </defs>
      {S.lidShadow && <path d={`M${-w * 1.05},-0.5 C${-w * 0.6},${up * 1.5 - 2.4} ${w * 0.4},${up * 1.55 - 2.6} ${w * 1.15},${-tl - 1.2}`} fill="none" stroke={S.lidShadow} strokeOpacity={0.5} strokeWidth={2.6} strokeLinecap="round" />}
      {bags}
      <path d={eyeShape} fill={S.hollow ? '#05060c' : S.sclera} />
      <g clipPath={`url(#${cp})`}>
        {!S.hollow && <rect x={-w} y={-H * 1.5} width={w * 2.1} height={H * 0.9} fill="#2a1a40" opacity={0.2} />}
        <ellipse cx={ix} cy={iy} rx={ir * (S.hollow ? 0.6 : 1)} ry={ir * (S.hollow ? 0.6 : 1.14)} fill={`url(#${id})`} stroke={darken(S.iris[0], 0.6)} strokeWidth={0.45} />
        <ellipse cx={ix} cy={iy} rx={ir * 0.4 * F.pupil * (S.hollow ? 0.8 : 1)} ry={ir * 0.46 * F.pupil * (S.hollow ? 0.8 : 1)} fill={S.hollow ? '#f2f8ff' : '#06040a'} />
        <ellipse cx={ix} cy={-H * 0.55 + iy * 0.2} rx={ir * 0.95} ry={ir * 0.42} fill="#0a0612" opacity={S.hollow ? 0 : 0.35} />
        {!S.hollow && <>
          <ellipse cx={ix - ir * 0.36} cy={iy - ir * 0.42} rx={ir * 0.27} ry={ir * 0.3} fill="#fff" opacity={0.95} />
          <circle cx={ix + ir * 0.38} cy={iy + ir * 0.4} r={ir * 0.13} fill="#fff" opacity={0.7} />
        </>}
      </g>
      <path d={upper} fill="none" stroke={S.lash} strokeWidth={S.lashW * 1.15} strokeLinecap="round" />
      <path d={`M${w * 0.1},${up * 0.98 + 0.2} C${w * 0.4},${up * 1.02} ${w * 0.7},${up * 0.5 - 0.5} ${w},${-tl}`} fill="none" stroke={S.lash} strokeWidth={S.lashW * 1.9} strokeLinecap="round" />
      <path d={`M${w},${-tl} q2.6,-0.2 4.5,-2.4`} fill="none" stroke={S.lash} strokeWidth={S.lashW * 0.9} strokeLinecap="round" />
      <path d={`M${-w * 0.95},0.8 C${-w * 0.5},${low * 1.08} ${w * 0.4},${low * 1.04} ${w * 0.95},${-tl + 0.4}`} fill="none" stroke={darken(S.lash, 0.1)} strokeOpacity={0.55} strokeWidth={0.55} />
      <path d={`M${-w * 0.8},${up * 1.25 - 0.9} C${-w * 0.3},${up * 1.55 - 1.2} ${w * 0.4},${up * 1.5 - 1.1} ${w * 0.9},${-tl - 1.3}`} fill="none" stroke={T.sh} strokeWidth={0.5} opacity={0.8} />
    </g>
  );
}
function browArt(S: FaceStyle, F: Face) {
  const { len: L, w, c } = S.brow;
  const yi = -3.0 * F.brow - F.lift * 2.8, yo = 1.3 * F.brow - F.lift * 2.4;
  const xi = -L * 0.5 + F.brow * -0.4, xo = L * 0.5;
  return <path d={`M${xi},${yi} Q${(xi + xo) / 2},${Math.min(yi, yo) - 1.8} ${xo},${yo}`} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" />;
}
function mouthArt(S: FaceStyle, F: Face) {
  const w = S.mouthW * (1 + F.curve * 0.08 + F.mouth * 0.05);
  const cy = -F.curve * 1.7 + F.mouth * 0.3;
  const o = F.mouth * 5.5;
  const lipD = darken(S.lips, 0.35);
  const up = `M${-w},${cy * 0.4} Q${-w * 0.45},${-1.1 - o * 0.1} 0,${-0.8} Q${w * 0.45},${-1.1 - o * 0.1} ${w},${cy * 0.4}`;
  const lo = `M${-w},${cy * 0.4} Q0,${1.6 + o + Math.max(0, F.curve) * 0.8} ${w},${cy * 0.4}`;
  return (
    <g>
      {F.mouth > 0.08 && <path d={`M${-w},${cy * 0.4} Q0,${-1.2} ${w},${cy * 0.4} Q0,${1.6 + o} ${-w},${cy * 0.4}Z`} fill="#2a060f" />}
      {F.mouth > 0.3 && <rect x={-w * 0.55} y={-0.8} width={w * 1.1} height={1.5} rx={0.6} fill="#f4eee8" opacity={0.9} />}
      <path d={lo} fill="none" stroke={S.lips} strokeWidth={1.7} strokeLinecap="round" opacity={0.92} />
      <path d={up} fill="none" stroke={lipD} strokeWidth={1.1} strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------- hair
export function hairCap(c: DrawCtx, H: HeadModel, mat: Mat, o: { grow?: number; front?: number } = {}) {
  const S = H.S, { sk, sc } = c;
  const g = o.grow ?? 1.07;
  const lv = [0.99, 0.94, 0.88, 0.8, 0.72, 0.64, 0.56, 0.48, 0.4, 0.32, 0.24, 0.16, 0.08, 0, -0.08, -0.16, -0.24, -0.32, -0.4];
  const rings: Ring[] = lv.map((t) => {
    const cc = Math.sqrt(1 - t * t);
    const w = t < 0 ? lerp(1, S.chinW, Math.pow(-t, 1.3)) : 1;
    return { c: add(sk.head, ap(sk.Hf, [0, S.ry * t * 1.0 + 0.6, -0.8 + (t < 0 ? S.jawFwd * Math.pow(-t, 1.2) * 0.4 : 0)])), m: sk.Hf, rx: S.rx * cc * w * g + 0.8, rz: S.rz * cc * w * g + 0.8 };
  });
  const seg = 32;
  sc.lathe(rings, {
    mat, seg, ow: 0.9, bias: 0.2,
    skip: (i, j) => {
      const a = (((j + 0.5) / seg) * 360 + 180) % 360 - 180; // -180..180, 0 = front
      const t = lv[i];
      const half = o.front ?? 44;
      if (t > 0.62) return Math.abs(a) < half * (1 - (t - 0.62) * 1.9) * 0.7;
      return Math.abs(a) < (t > 0.2 ? half * 0.98 : 98);
    },
  });
}

export interface LockOpts {
  phi: number; t: number; len: number; w: number; mat: Mat; n?: number; dt?: number; follow?: number;
  gw?: number; ow?: number; side?: number; seed?: number; bias?: number; sway?: number; lag?: number; off?: number; fwd?: number; stop?: number; hug?: boolean; ho?: number;
}
export function hairLock(c: DrawCtx, H: HeadModel, o: LockOpts) {
  const n = o.n ?? 9;
  const seg = o.len / (n - 1);
  const nf = Math.max(2, Math.floor(n * (o.follow ?? 0.4)));
  const dt = o.dt ?? 0.13;
  const pts: V3[] = [];
  for (let i = 0; i < nf; i++) {
    const t = Math.max(o.stop ?? -0.5, o.t - i * dt);
    pts.push(H.pt(o.phi + (o.side ?? 0) * i * 1.2, t, (o.off ?? 1.1) + i * 0.1 + (o.fwd ?? 0) * (i / nf)));
  }
  let p = pts[pts.length - 1];
  const dg = drag(c, o.lag ?? 5, 'head');
  const dg2 = drag(c, (o.lag ?? 5) * 2, 'head');
  const hd = c.sk.head;
  const out = norm([p[0] - hd[0], 0, p[2] - hd[2]]);
  const seed = o.seed ?? 0;
  for (let i = nf; i < n; i++) {
    const f = (i - nf + 1) / (n - nf);
    const dir = norm(add(add(mul([0, -1, 0], o.gw ?? 1), mul(out, (o.ow ?? 0.25) * (1 - f * 0.6))), mul(windVec(c, i + seed, 0.3 * (o.sway ?? 1)), f)));
    p = add(p, mul(dir, seg));
    const dgi = mix3(dg, dg2, f);
    const q = add(add(p, mul(dgi, 0.55 * f * f)), mul(windVec(c, i + seed * 7, 3.2 * c.wind * f * f), 1));
    p = pushOut(q, c.caps.all, 0.9);
    if (!o.hug && p[1] > hd[1] - H.S.ry * 1.15) {
      const dx = p[0] - hd[0], dz = p[2] - hd[2];
      const e = Math.hypot(dx / (H.S.rx + (o.ho ?? 3.5)), dz / (H.S.rz + (o.ho ?? 3.5)));
      if (e < 1) { p = [hd[0] + dx / (e || 1e-3), p[1], hd[2] + dz / (e || 1e-3)]; }
    }
    pts.push(p);
  }
  const m = pts.length;
  const ws = pts.map((_, i) => { const f = i / (m - 1); return o.w * (0.75 + 0.45 * Math.sin(Math.PI * Math.min(1, f * 1.0))) * (1 - Math.pow(f, 2.2) * 0.93); });
  c.sc.tube(pts, ws, o.mat, { bias: o.bias ?? 0, hl: 0.32, ow: 0.5, shade: false });
  return pts;
}

// ---------------------------------------------------------------- cloth
export interface SkirtSpec {
  mat: Mat; bands?: (Mat | undefined)[]; top: V3; m: M3; rx0: number; rz0: number; rx1: number; rz1: number; drop: number;
  rings?: number; seg?: number; foldN?: number; foldAmp?: number; lag?: number; dragK?: number; swayK?: number; hemRag?: number;
  curve?: number; twoSided?: boolean; skipFront?: (ring: number, a: number) => boolean; margin?: number; bias?: number; hint?: V3; fwdPush?: number;
}
/** hanging garment (coat skirt, robe, dress): rings under gravity with follow-through drag, folds and leg collision */
export function skirt(c: DrawCtx, S: SkirtSpec): Ring[] {
  const n = S.rings ?? 6;
  const seg = S.seg ?? 18;
  const dg = drag(c, S.lag ?? 4, 'hips');
  const dg2 = drag(c, (S.lag ?? 4) * 2.2, 'hips');
  const up = ap(S.m, [0, -1, 0]);
  const rings: Ring[] = [];
  const legs = c.caps.legs;
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const gdir = norm(mix3(up, [0, -1, 0], clamp(f * 1.4)));
    let ctr = add(S.top, mul(gdir, S.drop * f));
    ctr = add(ctr, mul(mix3(dg, dg2, f), (S.dragK ?? 0.5) * Math.pow(f, 1.6)));
    ctr = add(ctr, mul(windVec(c, i, 4.5 * (S.swayK ?? 1) * (0.3 + c.wind)), f * f));
    const m = basisY(sub(add(S.top, mul(gdir, S.drop * (f + 0.05))), ctr).map((x, k) => x + (k === 1 ? -0.01 : 0)) as V3, S.hint ?? ap(c.sk.B, [0, 0, 1]));
    const e = Math.pow(f, S.curve ?? 1.2);
    rings.push({ c: ctr, m, rx: lerp(S.rx0, S.rx1, e), rz: lerp(S.rz0, S.rz1, e) });
  }
  const fn = S.foldN ?? 7, fa = S.foldAmp ?? 0.06;
  const mg = S.margin ?? 1.4;
  c.sc.lathe(rings, {
    mat: S.mat, bands: S.bands, seg, bias: S.bias ?? 0.1, twoSided: S.twoSided ?? true,
    k: (i, a) => 1 + (fa * Math.sin(a * fn + 0.7 * Math.sin(a * 2.3)) + (S.hemRag ?? 0) * 0.5 * noise(a * 3 + i, c.seed)) * Math.pow(i / n, 1.1),
    deform: (p, i) => {
      let q = p;
      if (i > 0 && legs.length) q = pushOut(q, legs, mg);
      return q;
    },
    skip: S.skipFront ? (i, j) => S.skipFront!(i, (j / seg) * 360) : undefined,
  });
  return rings;
}

/** soft hanging chain with bells/beads/tassels: returns points (for attaching) */
export function chainPts(c: DrawCtx, anchor: V3, pastJoint: 'hips' | 'wrR' | 'wrL' | 'head' | 'top', n: number, seg: number, lag: number, phase: number, extra: V3 = [0, 0, 0]): V3[] {
  const dg = drag(c, lag, pastJoint);
  const pts: V3[] = [anchor];
  let p = anchor;
  for (let i = 1; i < n; i++) {
    const f = i / (n - 1);
    p = add(p, [0, -seg, 0]);
    const q = add(add(p, mul(dg, 0.9 * f)), add(mul(extra, f), mul(windVec(c, i + phase, 1.2 + c.wind * 3), f)));
    p = pushOut(q, c.caps.all, 1);
    pts.push(p);
  }
  return pts;
}

export { lighten, darken, mix, mEuler };
