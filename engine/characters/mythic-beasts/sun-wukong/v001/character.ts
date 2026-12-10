// SUN WUKONG v001 — construction.
import { BuildCtx, CharacterDef } from '../../core/types';
import { PAL, PROP, REST, EXPRESSIONS } from './rig';
import { CLIPS } from './clips';
import { ABILITIES } from './abilities';
import { V3, add, madd, mul, toW, norm, cross, sub } from '../../core/math3';
import { tufts } from '../../core/scene';
import { eye } from '../../core/face';

const A = PAL;

function staff(c: BuildCtx) {
  const { S, sk, p } = c;
  if (c.weapon === 'none') return;
  const L = Math.max(0.12, p.wl || 1);
  let o: V3, y: V3, x: V3;
  if (c.weapon === 'stowed') { o = toW(sk.head, [-8, 14, -22]); y = norm([0.1, 1, -0.2]); x = norm(cross(y, [0, 0, 1])); } else { o = sk.weapon.o; y = sk.weapon.y; x = sk.weapon.x; }
  const stow = c.weapon === 'stowed';
  const len = stow ? 28 : 150 * L, base = stow ? -2 : -36 * Math.min(L, 1.6);
  const r = stow ? 1.8 : 3.4 * Math.max(1, Math.sqrt(L * 0.9));
  const W = (a: number, b: number): V3 => add(add(o, mul(y, b)), mul(x, a));
  S.tube([W(0, base), W(0, len)], [r, r], { c: A.staff, lw: 1.4, bias: 4, cap: true });
  const band = (b: number, w: number) => S.tube([W(0, b - w), W(0, b + w)], [r * 1.38, r * 1.38], { c: A.gold, lw: 1.2, bias: 4.2, cap: false });
  band(base + 4 * r, 4 * r * 0.7); band(len - 4 * r, 4 * r * 0.7);
  if (!stow) for (const u of [0.3, 0.5, 0.7]) S.tube([W(0, base + (len - base) * u - 1), W(0, base + (len - base) * u + 1)], [r * 1.2, r * 1.2], { c: A.gold, lw: 0.8, bias: 4.1, cap: false });
  S.ell(W(0, len + r), null, [r * 1.5, r * 1.5, r * 1.5], { c: A.gold, lw: 1.2, bias: 4.2 });
  S.ell(W(0, base - r * 0.6), null, [r * 1.4, r * 1.4, r * 1.4], { c: A.gold, lw: 1.2, bias: 4.2 });
  if (p.rib > 0.05) { S.line([W(0, base), W(0, len)], '#ffe58a', 1.4, S.P(W(0, len / 2)).z + 6, 0.8); }
}

function ribbon(c: BuildCtx, base: V3, n: number, seed: number, w: number, col: string, drop: number, spread: V3) {
  const { S, t, drag: dr } = c;
  const pts: V3[] = [base];
  let q = base;
  for (let k = 1; k <= n; k++) {
    q = add(q, [-6 + dr[0] * 3.5 + Math.sin(t * 0.1 - k * 0.7 + seed) * 4 + spread[0] * 0.3, -drop - dr[1] * 2 + Math.sin(t * 0.13 + k + seed) * 1.6, dr[2] * 3 + Math.cos(t * 0.09 - k * 0.8 + seed) * 5 + spread[2] * 0.3]);
    pts.push(q);
  }
  S.tube(pts, pts.map((_, i) => w * (1 - i / (n + 1) * 0.6)), { c: col, lw: 1.2, bias: -3, seg: 3 });
}

function build(c: BuildCtx) {
  const { S, sk, p, t, drag: dr } = c;
  const hf = sk.head, hc = sk.headC;
  const sw = (i: number, a = 1) => Math.sin(t * 0.1 - i * 0.6) * a;
  // tail
  if (sk.tail.length) {
    const T = S.tube(sk.tail, [5.5, 6.4, 6.4, 6, 5.6, 5.2, 4.6, 4, 3.4, 3, 2.6], { c: A.fur, lw: 1.6, bias: -6 });
    tufts(S, T, { c: A.furLt, c2: A.fur, every: 3, len: 5, w: 0.4, flow: 0.7, seed: 5 });
    S.ell(sk.tail[sk.tail.length - 1], null, [4, 4, 4], { c: A.furLt, lw: 1, bias: -5.5 });
  }
  // ribbons & scarves (flowing accessories)
  ribbon(c, toW(sk.pelvis, [-6, 4, 8]), 8, 1, 6.5, A.red, 6, [0, 0, 3]);
  ribbon(c, toW(sk.pelvis, [-6, 4, -8]), 9, 3, 6, A.teal, 7, [0, 0, -3]);
  ribbon(c, toW(sk.chest, [-8, 18, 14]), 8, 5, 5.5, A.red, 5, [0, 0, 6]);
  // legs
  if (sk.leg) for (const k of ['r', 'l'] as const) {
    const g = sk.leg[k], bs = k === 'l' ? 0.6 : 0;
    const T = S.tube([g.hip, g.knee, g.hock], [9.4, 6.8, 5.2], { c: A.fur, lw: 1.7, bias: bs });
    tufts(S, T, { c: A.furLt, c2: A.fur, every: 3, len: 5, w: 0.4, flow: 0.6, seed: k === 'l' ? 2 : 4, to: 0.7 });
    S.tube([madd(g.knee, norm(sub(g.hock, g.knee)), -3), madd(g.hock, norm(sub(g.knee, g.hock)), -6)], [7.5, 6.2], { c: A.gold, lw: 1.4, bias: bs + 0.4 });
    S.ell(g.knee, null, [6.2, 6.2, 6.2], { c: A.goldDk, lw: 1.2, bias: bs + 0.5 });
    S.tube([g.hock, add(g.ball, [0, 3, 0]), add(g.toe, [0, 3, 0]), add(g.toe, [3, 6, 0])], [6, 5.6, 4.6, 2.6], { c: A.red, lw: 1.4, bias: bs + 0.8 });
    S.tube([add(g.hock, [0, 2, 0]), add(g.hock, [0, -6, 0])], [7, 7], { c: A.gold, lw: 1.1, bias: bs + 0.9, cap: false });
  }
  // torso + armour
  const frs = [sk.pelvis, sk.spine, sk.chest, sk.neckF];
  S.tube([sk.pelvis.o, sk.spine.o, add(sk.chest.o, mul(sk.chest.y, 5)), sk.neckF.o], [[13, 10], [11, 8.5], [16, 10.5], [8, 7]], { c: A.fur, lw: 1.8 }, frs);
  S.tube([sk.spine.o, add(sk.chest.o, mul(sk.chest.y, 9))], [[12.4, 9.6], [17.4, 12]], { c: A.gold, lw: 1.5, bias: 0.4 }, [sk.spine, sk.chest]);
  for (let j = 0; j < 4; j++) {
    const ln: V3[] = [];
    for (let a = -72; a <= 72; a += 18) { const r = (a * Math.PI) / 180; ln.push(toW(sk.chest, [Math.cos(r) * (13.4 + j * 0.8) + 1, -9 + j * 7.5, Math.sin(r) * (16.6 + j * 0.9)])); }
    S.line(ln, A.goldDk, 1.5, undefined, 0.95);
  }
  S.ell(toW(sk.chest, [14, 8, 0]), sk.chest, [3.8, 3.8, 3.8], { c: A.red, lw: 1.2, bias: 1 });
  S.tube([toW(sk.pelvis, [0, 6, 14]), toW(sk.pelvis, [8, 5, 0]), toW(sk.pelvis, [0, 6, -14])], [4.2, 4.2, 4.2], { c: A.red, lw: 1.3, bias: 1 });
  S.ell(toW(sk.pelvis, [11, 5, 0]), sk.pelvis, [4, 4.4, 4], { c: A.gold, lw: 1.2, bias: 1.2 });
  // lamellar kilt
  for (const [i, zz] of [[0, -9], [1, 0], [2, 9]] as [number, number][]) {
    const b = toW(sk.pelvis, [8, 2, zz]);
    S.poly([add(b, [0, 0, -5]), add(b, [0, 0, 5]), add(b, [dr[0] * 6 + sw(i, 2) + 2, -26 - (i % 2) * 4, 5]), add(b, [dr[0] * 6 + sw(i + 1, 2) + 2, -29, -5])], { c: i === 1 ? A.teal : A.red, lw: 1.3, bias: 1.1 }, false);
  }
  // pauldrons
  for (const sd of [1, -1]) { const sp = toW(sk.chest, [0, 19, sd * 21]); S.ell(sp, sk.chest, [10, 8, 11], { c: A.gold, lw: 1.5, bias: 2.4 }); S.ell(madd(sp, sk.chest.y, 5), sk.chest, [8, 5, 9], { c: A.goldDk, lw: 1.3, bias: 2.5 }); }
  // neck + head
  S.tube([sk.neckF.o, add(hf.o, mul(hf.y, 4))], [8, 7.4], { c: A.fur, lw: 1.5, bias: 1 });
  // phoenix-wing plumes (flow with drag)
  for (const sd of [1, -1]) {
    const a = toW(hf, [-2, 26, sd * 8]);
    const pts: V3[] = [a, toW(hf, [-6, 42, sd * 12]), toW(hf, [-18, 62, sd * 17])].map((q, i) => add(q, [dr[0] * 4 * i + sw(i + sd, 2.5), dr[1] * 3 * i, dr[2] * 4 * i]));
    pts.push(add(pts[2], [-24 + dr[0] * 14 + sw(5, 4), 8 + dr[1] * 5, sd * 8 + sw(3, 6)]));
    const T = S.tube(pts, [2.2, 3.4, 3, 0.6], { c: '#d83c3c', lw: 1.2, bias: -2, seg: 5 });
    for (let i = 3; i < T.length - 1; i += 2) { const q = T[i]; S.add(q.z - 1.9, `<path d="M${q.x} ${q.y}l${q.nx * 7 * sd} ${q.ny * 7 * sd}M${q.x} ${q.y}l${-q.nx * 7 * sd} ${-q.ny * 7 * sd}" stroke="${i % 4 ? '#f2c14a' : '#c32730'}" stroke-width="1.3" stroke-linecap="round"/>`); }
  }
  S.ell(hc, hf, [19, 18.5, 18], { c: A.fur, lw: 1.8, bias: 2 });
  // face mask
  S.ell(add(add(hc, mul(hf.x, 9)), mul(hf.y, -3)), hf, [11, 15, 14.5], { c: A.face, lw: 0, bias: 2.2, hi: false });
  S.ell(add(add(hc, mul(hf.x, 15)), mul(hf.y, -8)), hf, [9, 7.5, 10], { c: A.face, lw: 1.3, bias: 2.4 });
  S.ell(add(add(hc, mul(hf.x, 22)), mul(hf.y, -4)), hf, [3, 2.6, 3.8], { c: A.faceDk, lw: 1, bias: 2.6, shade: false });
  for (const sd of [1, -1]) {
    S.ell(toW(hf, [-2, 18, sd * 18.5]), hf, [4, 9, 9], { c: A.fur, lw: 1.5, bias: 1.5 });
    S.ell(toW(hf, [-1, 18, sd * 20]), hf, [2.4, 6, 6], { c: A.face, lw: 0, bias: 1.55, shade: false });
    S.ell(toW(hf, [0, 14, sd * 17]), hf, [5, 5, 4], { c: A.furLt, lw: 0, bias: 1.9 });
  }
  // brow tuft + eyes + mouth
  const ax: V3 = [19, 18.5, 18];
  for (const side of [1, -1] as const) {
    const sf = S.surf(hc, hf, ax, side * 28, 6);
    S.decal(sf, eye(S, { w: 7.6, h: 6.2, open: p.eye, slant: -p.brow * 22, side, sclera: '#fff6e0', iris: '#e7a31e', irisR: 4.6, pupil: 'round', pupilC: '#2a1206', line: '#3a1a10', gx: p.gx, gy: p.gy, lash: 0, ring: '#7a3c0a' }), 26, 0.02);
    const sb = S.surf(hc, hf, ax, side * 30, 24);
    S.decal(sb, `<path d="M${-side * 9} ${3 + p.brow * 2}Q0 ${-5 - p.brow * 3} ${side * 9} ${-p.brow * -5 + 2}" stroke="${A.furDk}" stroke-width="4.2" fill="none" stroke-linecap="round"/>`, 27, 0.02);
  }
  const mo = S.surf(hc, hf, ax, 0, -30);
  const op = p.mouth * 7, sm = p.smile * 4;
  S.decal(mo, `<path d="M-9 ${-sm * 0.6}Q0 ${op + 3 + sm} 9 ${-sm * 0.6}Q0 ${-1 - op * 0.4 + sm * 0.2} -9 ${-sm * 0.6}Z" fill="${op > 1.5 ? '#5a1620' : A.faceDk}" stroke="#6e2a22" stroke-width="1.2" stroke-linejoin="round"/>${op > 3 ? `<path d="M-5 -1l1.5 3l1.5 -3M2 -1l1.5 3l1.5 -3" fill="#fff"/>` : ''}`, 26, 0.02);
  // gold circlet
  const dia: V3[] = [];
  for (let a = -84; a <= 84; a += 21) { const r = (a * Math.PI) / 180; dia.push(toW(hf, [Math.cos(r) * 19, 13 + Math.cos(r) * 2, Math.sin(r) * 18.4])); }
  S.tube(dia, dia.map(() => 2.5), { c: A.gold, lw: 1.1, bias: 2.7, seg: 3 });
  S.ell(toW(hf, [19.5, 14, 0]), hf, [3, 3, 3], { c: A.jade, lw: 1, bias: 3 });
  S.ell(toW(hf, [0, 24, 0]), hf, [6, 5, 6], { c: A.gold, lw: 1.2, bias: 2.6 });
  // arms
  const arm = (k: 'l' | 'r') => {
    const a = sk.arm[k];
    const T = S.tube([a.s, a.e, a.w], [7.4, 5.6, 4.6], { c: A.fur, lw: 1.6, bias: 3 });
    tufts(S, T, { c: A.furLt, c2: A.fur, every: 3, len: 5, w: 0.4, flow: 0.6, seed: k === 'l' ? 7 : 9, to: 0.8 });
    S.tube([madd(a.e, norm(sub(a.w, a.e)), 6), madd(a.w, norm(sub(a.w, a.e)), -2)], [6.2, 5.4], { c: A.gold, lw: 1.3, bias: 3.2 });
    const up = norm(cross(a.dir, sk.chest.z)), sd = norm(cross(a.dir, up));
    const grip = k === 'r' && c.weapon === 'drawn' ? 3 : 0, cu = (p.cl ?? 0) * 2 + grip;
    S.ell(madd(a.w, a.dir, 6), null, [6.4, 6.4, 5], { c: A.fur, lw: 1.2, bias: 3.3 });
    for (let i = 0; i < 4; i++) { const off = (i - 1.5) * 3, b0 = madd(madd(a.w, a.dir, 9), sd, off), b1 = madd(madd(b0, a.dir, 5.5), up, -cu * 0.8), tp = madd(madd(b1, a.dir, 4.5), up, -cu * 1.4 - 1.5); S.tube([b0, b1, tp], [2.4, 2, 1.6], { c: A.face, lw: 0.9, bias: 3.4, shade: false }); }
    S.tube([madd(madd(a.w, a.dir, 4), up, 3), madd(madd(a.w, a.dir, 11), up, 0 - cu * 0.4)], [2.4, 1.8], { c: A.face, lw: 0.9, bias: 3.45, shade: false });
  };
  arm('r'); arm('l');
  staff(c);
  if (c.damage > 0.05) { const sf = S.surf(sk.chest.o, sk.chest, [16, 24, 18], -10, 0); S.decal(sf, `<path d="M-6 -10l4 8l-4 5l5 7" stroke="#7a1d2d" stroke-width="${1.4 + c.damage * 2}" fill="none"/>`, 1.2, 0.05); }
}

function sockets(c: BuildCtx): Record<string, V3> {
  const { sk, p } = c; const hf = sk.head, w = sk.weapon, L = Math.max(0.12, p.wl || 1);
  return {
    weapon_tip: madd(w.o, w.y, 150 * L), weapon_base: madd(w.o, w.y, -36 * Math.min(L, 1.6)), weapon_mid: madd(w.o, w.y, 75 * L), fx_eyes: toW(hf, [16, 2, 0]), fx_mouth: toW(hf, [20, -8, 0]),
    fx_chest: toW(sk.chest, [14, 6, 0]), fx_hair: toW(hf, [-4, 20, 0]), fx_tail_tip: sk.tail[sk.tail.length - 1], fx_hand_l: sk.arm.l.tip, fx_hand_r: sk.arm.r.tip,
    fx_cloud: [sk.root[0], sk.leg ? Math.min(sk.leg.l.ball[1], sk.leg.r.ball[1]) - 3 : 0, sk.root[2]], fx_back: toW(sk.chest, [-16, 10, 0]),
  };
}

export const sunWukong: CharacterDef = {
  meta: {
    id: 'sun-wukong', name: 'Sun Wukong', nameVi: 'Tôn Ngộ Không', role: 'protector', version: 'v001', origin: 'Journey to the West (Chinese literature) — original design interpretation',
    archetype: 'Golden Monkey King', heightPx: 178, rigType: 'primate biped: long arms, prehensile-style tail chain, scarf/plume ribbon chains, 2-hand staff grip IK, scalable weapon',
    description: 'Agile golden-furred monkey warrior in lamellar gold-and-crimson armour with trailing scarves, a winged circlet with two flowing plumes, a mischievous peach face and the transforming Ruyi staff.',
    loreStatus: 'proposed', notes: ['Abilities are proposed lore pending owner approval.', 'Original stylisation of a public-domain literary figure; not derived from any film, game or commercial adaptation.'],
  },
  prop: PROP, rest: REST, clips: CLIPS, expressions: EXPRESSIONS, abilities: ABILITIES,
  weapons: [{ id: 'ruyi-staff', label: 'Ruyi transforming staff', length: 150 }],
  palette: PAL, build, sockets, portrait: { socket: 'head', size: 150, az: 26, dy: -10 }, stage: { height: 178, centerY: 89 }, defaultClip: 'idle', weaponLen: 150,
};
