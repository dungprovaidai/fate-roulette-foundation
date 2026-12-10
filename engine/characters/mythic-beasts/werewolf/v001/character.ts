// WEREWOLF v001 — construction.
import { BuildCtx, CharacterDef } from '../../core/types';
import { PAL, PROP, REST, EXPRESSIONS } from './rig';
import { CLIPS } from './clips';
import { ABILITIES } from './abilities';
import { V3, add, madd, mul, toW, dirW, norm, cross, eul } from '../../core/math3';
import { tufts, Scene } from '../../core/scene';
import { eye } from '../../core/face';

const A = PAL;
const fang = (S: Scene, base: V3, dir: V3, side: V3, len: number, w: number, col: string) =>
  S.poly([madd(base, side, w), madd(base, dir, len), madd(base, side, -w)], { c: col, lw: 0.7, shade: false, bias: 1.2 }, false);

function paw(c: BuildCtx, a: { w: V3; dir: V3 }, bias: number, grip: boolean) {
  const { S, sk } = c;
  const up = norm(cross(a.dir, sk.chest.z)), sd = norm(cross(a.dir, up));
  S.ell(madd(a.w, a.dir, 8), null, [11, 11, 8], { c: A.fur, lw: 1.4, bias });
  const cu = grip ? 7 : c.p.cl ?? 0;
  for (let i = 0; i < 4; i++) {
    const off = (i - 1.5) * 4.6;
    const b0 = madd(madd(a.w, a.dir, 14), sd, off), b1 = madd(madd(b0, a.dir, 8), up, -cu * 0.6 - 1), tp = madd(madd(b1, a.dir, 9), up, -3 - cu);
    S.tube([b0, b1], [4.6, 3.8], { c: A.fur, lw: 1, bias: bias + 0.1, shade: false });
    S.tube([b1, tp], [3, 0.3], { c: A.claw, lw: 0.9, bias: bias + 0.2 });
  }
  S.tube([madd(a.w, a.dir, 4), madd(a.w, a.dir, 14)], [7.8, 7.8], { c: A.silver, lw: 1.3, bias: bias + 0.05, cap: false });
}

function chainWeapon(c: BuildCtx) {
  const { S, sk, p, t } = c;
  if (c.weapon === 'none') return;
  const L = 175 * (p.wl || 1);
  let g: V3, d: V3, sag: number;
  if (c.weapon === 'stowed') { g = toW(sk.pelvis, [-4, 6, -16]); d = [0, -1, 0]; sag = 6; } else { g = sk.weapon.o; d = mul(sk.weapon.y, -1); sag = L * 0.16 + Math.sin(t * 0.18) * 3; }
  const pts: V3[] = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(add(madd(g, d, (c.weapon === 'stowed' ? 70 : L) * u), [c.drag[0] * 10 * u, -sag * Math.sin(Math.PI * u) * (c.weapon === 'stowed' ? 0.2 : 1) + c.drag[1] * 4 * u, 0])); }
  const end = pts[16];
  let s = '';
  pts.forEach((q, i) => {
    if (i === 0 || i === 16) return;
    const a = S.P(q), b = S.P(pts[i + 1]);
    const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    s += `<ellipse cx="${a.x}" cy="${a.y}" rx="6.2" ry="3.3" transform="rotate(${ang + (i % 2 ? 90 : 0)} ${a.x} ${a.y})" fill="none" stroke="${A.silverDk}" stroke-width="3.2"/><ellipse cx="${a.x}" cy="${a.y}" rx="6.2" ry="3.3" transform="rotate(${ang + (i % 2 ? 90 : 0)} ${a.x} ${a.y})" fill="none" stroke="${A.silver}" stroke-width="1.5"/>`;
  });
  S.add(S.P(pts[8]).z + 6, s);
  S.ell(end, null, [13, 13, 13], { c: '#aab6c4', lw: 1.6, bias: 7 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; const dd: V3 = [Math.cos(a), Math.sin(a), Math.sin(a * 2) * 0.6]; S.tube([madd(end, dd, 11), madd(end, dd, 23)], [3.4, 0.4], { c: A.silver, lw: 1, bias: 7.2, shade: false }); }
}

function build(c: BuildCtx) {
  const { S, sk, p, t, drag: dr } = c;
  const hf = sk.head, hc = sk.headC;
  const sw = (i: number, a = 1) => Math.sin(t * 0.09 - i * 0.6) * a;

  // tail
  if (sk.tail.length) {
    const T = S.tube(sk.tail, [7, 9, 11, 11, 9, 7, 4.5, 1.5], { c: A.fur, lw: 1.8, bias: -6 });
    tufts(S, T, { c: A.furLt, c2: A.fur, every: 2, len: 7, w: 0.4, flow: 0.9, seed: 3 });
    const tipp = sk.tail[sk.tail.length - 1];
    S.ell(tipp, null, [6, 6, 6], { c: A.furLt, lw: 1, bias: -5.5 });
  }
  // legs (digitigrade) with torn trousers
  if (sk.leg) for (const k of ['r', 'l'] as const) {
    const g = sk.leg[k];
    const bs = k === 'l' ? 0.6 : 0;
    const T = S.tube([g.hip, g.knee, g.hock, add(g.ball, [0, 3, 0]), add(g.toe, [0, 2, 0])], [16, 11.5, 7.4, 6.6, 4.6], { c: A.fur, lw: 1.9, bias: bs });
    tufts(S, T, { c: A.furLt, c2: A.fur, every: 3, len: 9, w: 0.4, flow: 0.6, seed: k === 'l' ? 2 : 6, from: 0.05, to: 0.75 });
    const mid = add(g.hip, mul(add(g.knee, mul(g.hip, -1)), 0.62));
    const sh = S.tube([g.hip, mid, add(g.knee, mul([0, 1, 0], 4)), madd(g.knee, norm(add(g.hock, mul(g.knee, -1))), 12)], [15.5, 13.5, 11.2, 10.8], { c: A.cloth, lw: 1.6, bias: bs + 0.3 });
    tufts(S, sh, { c: A.clothDk, every: 3, len: 6, w: 0.5, flow: 0.2, seed: 9, from: 0.7, to: 1, skip: 0.2 });
    for (const d of [-6, 0, 6]) { const tz = add(g.toe, [0, 0, d]); S.tube([add(g.ball, [0, 2, d * 0.8]), tz, madd(tz, g.fwd, 9)], [3.8, 3, 0.4], { c: A.claw, lw: 1, bias: bs + 1 }); }
  }
  // torso
  const tp: V3[] = [sk.pelvis.o, sk.spine.o, add(sk.chest.o, mul(sk.chest.y, 6)), sk.neckF.o];
  const TT = S.tube(tp, [[20, 16], [21, 16], [33, 21], [17, 14]], { c: A.fur, lw: 2, bias: 0 }, [sk.pelvis, sk.spine, sk.chest, sk.neckF]);
  tufts(S, TT, { c: A.furLt, c2: A.fur, every: 3, len: 10, w: 0.4, flow: 0.5, seed: 4, from: 0.05, to: 0.97 });
  S.ell(add(sk.chest.o, add(mul(sk.chest.x, 9), mul(sk.chest.y, 2))), sk.chest, [17, 25, 23], { c: A.belly, lw: 0, bias: 0.4, shade: false });
  S.ell(add(sk.spine.o, mul(sk.spine.x, 8)), sk.spine, [13, 22, 15], { c: A.belly, lw: 0, bias: 0.4, shade: false });
  // belt + rags
  S.tube([toW(sk.pelvis, [0, 8, 24]), toW(sk.pelvis, [4, 6, 0]), toW(sk.pelvis, [0, 8, -24])], [5, 5, 5], { c: '#5a4636', lw: 1.3, bias: 1 });
  [0, 1, 2].forEach((i) => { const b = toW(sk.pelvis, [8, 0, -14 + i * 14]); S.tube([b, add(b, [dr[0] * 8 + sw(i, 2), -34 - i % 2 * 8, dr[2] * 5])], [7, 1.4], { c: A.cloth, lw: 1.2, bias: 1.2 }); });
  // shoulders & arms
  const arm = (k: 'l' | 'r') => {
    const a = sk.arm[k];
    const T = S.tube([a.s, a.e, a.w], [14, 11, 9], { c: A.fur, lw: 2, bias: 3 });
    tufts(S, T, { c: A.furLt, c2: A.fur, every: 3, len: 9, w: 0.4, flow: 0.6, seed: k === 'l' ? 5 : 11, from: 0.1, to: 0.9 });
    S.ell(a.s, sk.chest, [14, 13, 14], { c: A.fur, lw: 1.8, bias: 2.8 });
    paw(c, a, 3.4, k === 'r' && c.weapon === 'drawn');
  };
  // neck + mane
  const nk = S.tube([sk.neckF.o, madd(sk.neckF.o, sk.neckF.y, 8), add(hf.o, mul(hf.y, 6))], [17, 15, 15], { c: A.fur, lw: 1.8, bias: 1 });
  tufts(S, nk, { c: A.furLt, c2: A.furDk, every: 2, len: 16, w: 0.5, flow: 0.9, seed: 21 });
  for (let i = 0; i < 7; i++) {
    const b = toW(hf, [-8, 6 + i * 2, -14 + i * 4.6]);
    S.tube([b, add(b, [-12 + dr[0] * 4 + sw(i, 3), -16 + dr[1] * 3, dr[2] * 3]), add(b, [-24 + dr[0] * 9 + sw(i + 2, 4), -30 + dr[1] * 6, 0])], [6, 5, 0.8], { c: i % 2 ? A.furLt : A.fur, lw: 1, bias: -3 });
  }
  // ears
  for (const sd of [1, -1]) {
    const e = p.ear;
    const base = (u: number, v: number): V3 => toW(hf, [-4 + u, 20 + v, sd * (10 + u * 0.3)]);
    const tip = toW(hf, [-8 - Math.max(0, -e) * 16, 46 + e * 6 - Math.max(0, -e) * 16, sd * (22 + Math.max(0, -e) * 14)]);
    S.poly([base(-8, 0), tip, base(8, 2)], { c: A.fur, lw: 1.5, bias: 2.2 }, false);
    S.poly([base(-5, 3), madd(tip, hf.y, -6), base(5, 4)], { c: '#5d4a4f', lw: 0, bias: 2.3, shade: false }, false);
  }
  // cranium + muzzle + jaw
  S.ell(hc, hf, [25, 22, 22], { c: A.fur, lw: 1.9, bias: 2 });
  const mz = [madd(add(hc, mul(hf.y, -2)), hf.x, 8), madd(add(hc, mul(hf.y, -5)), hf.x, 26), madd(add(hc, mul(hf.y, -7)), hf.x, 41)];
  const mt = S.tube(mz, [15.5, 13.5, 10], { c: A.muzzle, lw: 1.8, bias: 2.6 });
  tufts(S, mt, { c: A.furLt, every: 3, len: 5, w: 0.4, flow: 0.8, seed: 7, to: 0.6 });
  S.ell(add(mz[2], mul(hf.x, 5)), hf, [7, 5.8, 7.6], { c: A.nose, lw: 1.2, bias: 3.2 });
  const jaw = p.mouth * 44 + (c.expr === 'howl' ? 0 : 0);
  const hinge = toW(hf, [-2, 0, 0]);
  const jd = norm(dirW(hf, eul([1, 0, 0], jaw, 0, 0)));
  const jw = [madd(hinge, hf.y, -6), madd(add(hinge, mul(hf.y, -8)), jd, 24), madd(add(hinge, mul(hf.y, -10)), jd, 44)];
  if (p.mouth > 0.12) S.poly([madd(mz[1], hf.y, -9), madd(mz[2], hf.y, -8), jw[2], jw[1], jw[0]], { c: A.gum, lw: 0, bias: 2.2, shade: false }, false);
  S.tube(jw, [10, 8, 5.4], { c: A.muzzle, lw: 1.7, bias: 2.7 });
  const sdv = hf.z;
  for (let i = 0; i < 5; i++) {
    const u = i / 4;
    for (const sd of [1, -1]) {
      const tb = madd(add(madd(hc, hf.x, 16 + u * 22), mul(hf.y, -13 - u * 3)), sdv, sd * (9 - u * 3.5));
      fang(S, tb, [0, -1, 0].map((_, j) => hf.y[j] * -1) as V3, hf.x, (i === 0 ? 11 : 6) + p.snarl * 4, 1.9, '#f4f0e4');
      const lb = madd(add(madd(hinge, jd, 14 + u * 20), mul(hf.y, -9 - u * 2)), sdv, sd * (8 - u * 3));
      fang(S, lb, hf.y, hf.x, (i === 0 ? 9 : 5) + p.snarl * 3, 1.7, '#ece7d8');
    }
  }
  // face decals: eyes, brows, snarl wrinkles
  const ax: V3 = [25, 22, 22];
  for (const side of [1, -1] as const) {
    const sf = S.surf(hc, hf, ax, side * 50, 10);
    const open = p.eye;
    const e = eye(S, { w: 8.4, h: 5.8, open, slant: -p.brow * 26, side, sclera: '#f4efe0', iris: A.amber, irisR: 4.6, pupil: 'round', pupilC: '#120d08', line: '#22181a', gx: p.gx, gy: p.gy, lash: 0, ring: '#b8640f', pupSize: 0.9 + p.snarl * -0.2 });
    S.decal(sf, e, 26, 0.02);
    const sb = S.surf(hc, hf, ax, side * 54, 28);
    S.decal(sb, `<path d="M${-side * 11} ${-p.brow * 5 * -1 + 4 * 0}Q0 ${-9 - p.brow * 4} ${side * 10} ${(-p.brow * -6) - 2}" stroke="${A.furDk}" stroke-width="5.4" fill="none" stroke-linecap="round"/>`, 27, 0.02);
  }
  if (p.snarl > 0.3) { const q = S.P(add(mz[2], mul(hf.y, 9))); S.add(q.z + 4, `<path d="M${q.x - 10} ${q.y}q6 -8 14 -6M${q.x - 8} ${q.y + 5}q6 -8 14 -6" stroke="${A.furDk}" stroke-width="1.6" fill="none"/>`); }
  const cm = S.P(add(hc, mul(hf.x, 8)));
  void cm;
  arm('r'); arm('l');
  chainWeapon(c);
  // left cuff chain stub
  const lw = sk.arm.l.w;
  S.tube([lw, add(lw, [-4, -16 + sw(1, 2), 3]), add(lw, [-2, -28 + sw(2, 3), 6])], [3, 3, 3], { c: A.silverDk, lw: 1, bias: 3.8, shade: false });
  if (c.damage > 0.05) {
    const sfc = S.surf(add(sk.chest.o, mul(sk.chest.y, 2)), sk.chest, [22, 30, 29], -10, 5);
    for (let i = 0; i < 3; i++) S.decal(sfc, `<path d="M${-14 + i * 11} -18q4 14 -2 30" stroke="${A.wound}" stroke-width="${1.6 + c.damage * 1.8}" fill="none" stroke-linecap="round"/>`, 1.2, 0.05);
  }
}

function sockets(c: BuildCtx): Record<string, V3> {
  const { sk, p } = c; const hf = sk.head, w = sk.weapon;
  return {
    weapon_tip: madd(w.o, w.y, 175 * (p.wl || 1)), weapon_base: w.o, fx_eyes: toW(hf, [18, 12, 0]), fx_mouth: toW(hf, [50, -8, 0]), fx_chest: toW(sk.chest, [14, 6, 0]),
    fx_claw_l: sk.arm.l.tip, fx_claw_r: sk.arm.r.tip, fx_back: toW(sk.chest, [-20, 10, 0]), fx_tail_tip: sk.tail[sk.tail.length - 1], fx_moon: add(hf.o, [0, 130, 0]),
  };
}

export const werewolf: CharacterDef = {
  meta: {
    id: 'werewolf', name: 'Werewolf', nameVi: 'Người sói bạc', role: 'protector', version: 'v001', origin: 'European folklore — original design',
    archetype: 'Silver-gray guardian lycan', heightPx: 250, rigType: 'digitigrade biped ⇄ quadruped (shared skeleton, ground-targeted forelimb IK, FK tail)',
    description: 'Heavily muscled silver-gray wolf-man with a mobile expressive muzzle, ears and brows, a ruffed mane, torn trousers, silver-banded wrists and a moonsilver chain. Runs on two legs or drops to all fours.',
    loreStatus: 'proposed', notes: ['Abilities are proposed lore pending owner approval.'],
  },
  prop: PROP, rest: REST, clips: CLIPS, expressions: EXPRESSIONS, abilities: ABILITIES,
  weapons: [{ id: 'moonsilver-chain', label: 'Moonsilver chain-flail', length: 175 }],
  palette: PAL, build, sockets, portrait: { socket: 'head', size: 236, az: 34, dy: 8 }, stage: { height: 250, centerY: 125 }, defaultClip: 'idle', weaponLen: 175,
};
