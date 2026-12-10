// MEDUSA v001 — construction.
import { BuildCtx, CharacterDef } from '../../core/types';
import { PAL, PROP, REST, EXPRESSIONS } from './rig';
import { CLIPS } from './clips';
import { ABILITIES } from './abilities';
import { V3, add, madd, mul, toW, norm, cross, spline3, sub } from '../../core/math3';
import { eye } from '../../core/face';

const A = PAL;
export function tailCtl(c: BuildCtx): V3[] {
  const { sk, p, t } = c;
  const x = p.px, z = p.pz;
  const ctl: V3[] = [
    toW(sk.pelvis, [-4, -10, 0]),
    [x + 6, 50 + p.py * 0.6, z + 16],
    [x + 40 + p.tfw, 26, z + 56],
    [x - 14, 22, z + 92],
    [x - 86, 20, z + 54],
    [x - 150, 22, z - 16],
    [x - 208, 28 + p.tlift * 0.4, z - 52],
    [x - 250, 52 + p.tlift, z - 30],
  ];
  const sq = (q: V3, i: number): V3 => (i < 2 ? q : [x + (q[0] - x) * 0.66, q[1], z + (q[2] - z) * 0.8]);
  return ctl.map(sq).map((q, i) => (i < 2 ? q : ([q[0] + (p.tsw ?? 0) * 0.1 * i * 0.3, q[1], q[2] + p.sl * Math.sin(t * 0.09 - i * 0.95) * (i / 7) + (p.tsw ?? 0) * (i / 7) * (i / 7)] as V3)));
}

function snakes(c: BuildCtx) {
  const { S, sk, p, t, drag } = c;
  const hf = sk.head, hc = sk.headC;
  const N = 13, strike = p.sx ?? 0;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const phi = (-70 + u * 320 + (i % 2) * 8) * (Math.PI / 180) + Math.PI * 0.5 * 0; // around the crown, mostly back & sides
    const th = (14 + ((i * 37) % 34)) * (Math.PI / 180);
    const dl: V3 = [Math.cos(phi) * Math.cos(th) * -0.8 + 0.1, Math.sin(th), Math.sin(phi) * Math.cos(th)];
    let dir = norm(mul(add(mul(hf.x, dl[0]), add(mul(hf.y, dl[1]), mul(hf.z, dl[2]))), 1));
    let q = add(hc, mul(dir, 23));
    const len = 36 + ((i * 53) % 26), segs = 9, sl = len / segs;
    const pts: V3[] = [q];
    const amp = 0.1 + p.sn * 0.16, sp = 0.05 + p.sn * 0.05;
    const tgt: V3 = norm([1, 0.1 + (i % 3) * 0.12, (i % 5 - 2) * 0.18]);
    for (let k = 0; k < segs; k++) {
      const w = Math.sin(t * sp * 2 + i * 1.9 - k * 0.8) * amp * (0.4 + k / segs);
      const w2 = Math.cos(t * sp * 2 + i * 1.3 - k * 0.7) * amp * 0.7;
      let nd = add(dir, add(mul(hf.z, w), add(mul(hf.x, w2 * 0.6), [0, -(0.2 - p.sn * 0.12) - 0.03 * k * (1 - p.sn), 0] as V3)));
      nd = add(nd, [drag[0] * 0.05, drag[1] * 0.04, drag[2] * 0.05]);
      if (strike > 0) nd = add(mul(nd, 1 - strike * 0.5), mul(tgt, strike * 0.9 + 0.05));
      dir = norm(nd);
      q = madd(q, dir, sl * (1 + strike * 2.8));
      pts.push(q);
    }
    const col = A.snakes[i % A.snakes.length];
    const rd = pts.map((_, k) => 4.4 - (k / segs) * 2.7);
    const T = S.tube(pts, rd, { c: col, lw: 1.1, bias: -2 + (i % 3) * 0.2, seg: 3 });
    let m = '';
    for (let k = 2; k < T.length - 2; k += 3) { const s = T[k]; m += `<path d="M${s.x - s.nx * s.r * 0.8} ${s.y - s.ny * s.r * 0.8}L${s.x + s.nx * s.r * 0.8} ${s.y + s.ny * s.r * 0.8}" stroke="${k % 6 ? '#16301f' : '#e5d27c'}" stroke-width="1.1" stroke-opacity=".55"/>`; }
    S.add(T.reduce((a, b) => a + b.z, 0) / T.length - 1.9, m);
    const e = pts[segs], pr = pts[segs - 1];
    const hd = norm(sub(e, pr));
    S.tube([madd(e, hd, -2), madd(e, hd, 9)], [3.9, 2.5], { c: col, lw: 1.1, bias: -1.8, shade: true });
    const ey = S.P(madd(add(e, [0, 1.5, 0]), hd, 3));
    S.add(ey.z - 1.7, `<circle cx="${ey.x}" cy="${ey.y}" r="1.3" fill="${A.eye}"/>`);
    if (Math.sin(t * 0.3 + i * 2.3) > 0.55 || strike > 0.3) { const tp = madd(e, hd, 17 + strike * 6); S.tube([madd(e, hd, 8), tp], [0.7, 0.4], { c: '#b01c3c', lw: 0.5, bias: -1.7, shade: false }); S.tube([tp, add(madd(tp, hd, 5), [0, 2.5, 0]), ], [0.4, 0.2], { c: '#b01c3c', lw: 0.4, bias: -1.7, shade: false }); }
  }
}

function harpe(c: BuildCtx) {
  const { S, sk, p } = c;
  if (c.weapon === 'none') return;
  const L = p.wl || 1;
  let o: V3, y: V3, x: V3, z: V3;
  if (c.weapon === 'stowed') { o = toW(sk.pelvis, [-6, 8, -20]); y = norm([-0.35, -1, 0.2]); x = norm(cross(y, [0, 0, 1])); z = norm(cross(x, y)); } else { o = sk.weapon.o; y = sk.weapon.y; x = sk.weapon.x; z = sk.weapon.z; }
  const W = (a: number, b: number): V3 => add(add(o, mul(y, b * L)), mul(x, a * L));
  S.tube([W(0, -14), W(0, 24)], [3.3, 3.3], { c: '#5a2f26', lw: 1.3, bias: 4 });
  S.ell(W(0, 26), null, [5.5, 5.5, 5.5], { c: A.gold, lw: 1.2, bias: 4.2 });
  S.tube([W(-10, 29), W(10, 29)], [2.8, 2.8], { c: A.gold, lw: 1.2, bias: 4.2 });
  S.ell(W(0, -16), null, [5, 5, 5], { c: A.gold, lw: 1.2, bias: 4.2 });
  const blade: V3[] = [W(-4, 30), W(1, 58), W(12, 88), W(32, 112), W(60, 124), W(44, 100), W(30, 76), W(16, 52), W(8, 34)];
  S.poly(blade, { c: '#d9a64e', lw: 1.6, bias: 4.4 }, true);
  S.line([W(2, 34), W(5, 60), W(16, 88), W(36, 110)], '#fff1c0', 1.2, S.P(W(10, 70)).z + 5, 0.8);
  S.line([W(0, 32), W(8, 60), W(22, 86)], A.goldDk, 1, S.P(W(10, 70)).z + 5, 0.9);
}

function face(c: BuildCtx) {
  const { S, sk, p, t } = c;
  const hf = sk.head, hc = sk.headC;
  const ax: V3 = [22, 25, 20];
  S.ell(add(hc, mul(hf.y, -3)), hf, ax, { c: A.skin, lw: 1.7, bias: 2 });
  S.ell(add(add(hc, mul(hf.y, -19)), mul(hf.x, 4)), hf, [14, 9, 13], { c: A.skin, lw: 1.5, bias: 2.05 });
  S.ell(add(add(hc, mul(hf.y, -3)), mul(hf.x, 20)), hf, [4.4, 6.5, 4], { c: '#c1c490', lw: 1.1, bias: 2.4, hi: false });
  for (const sd of [1, -1]) S.tube([toW(hf, [0, 2, sd * 16]), toW(hf, [-2, 8, sd * 24])], [3, 1], { c: A.skin, lw: 1.1, bias: 1.8 });
  // diadem
  const dia: V3[] = [];
  for (let a = -86; a <= 86; a += 22) { const r = (a * Math.PI) / 180; dia.push(toW(hf, [Math.cos(r) * 21.5, 14 + Math.cos(r) * 3, Math.sin(r) * 19.6])); }
  S.tube(dia, [2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4], { c: A.gold, lw: 1.1, bias: 2.6, seg: 3 });
  S.ell(dia[4], hf, [3, 3, 3], { c: '#3dd68a', lw: 1, bias: 2.9 });
  const open = Math.max(0.05, p.eye);
  const glow = p.gz > 0.05 ? A.eye : undefined;
  for (const side of [1, -1] as const) {
    const sf = S.surf(add(hc, mul(hf.y, -3)), hf, ax, side * 36, 0);
    S.decal(sf, eye(S, { w: 9.8, h: 6.4, open, slant: -p.brow * 18, side, sclera: '#f0f0d8', iris: '#b6e63a', irisR: 5.2, pupil: 'slit', pupilC: '#10200a', line: '#18240f', lid: '#2a3a18', gx: p.gx, gy: p.gy, lash: 4, glow, ring: '#4a7d10', pupSize: 1 + p.gz * 0.8 }), 26, 0.02);
    const sb = S.surf(add(hc, mul(hf.y, -3)), hf, ax, side * 38, 16);
    S.decal(sb, `<path d="M${-side * 10} ${p.brow * 2 + 3}Q${-side * 1} ${-5 - p.brow * 3 + 0} ${side * 10} ${p.brow * -5 + 2}" stroke="#34411f" stroke-width="2.6" fill="none" stroke-linecap="round"/>`, 27, 0.02);
  }
  const mo = S.surf(add(hc, mul(hf.y, -3)), hf, ax, 0, -42);
  const op = p.mouth * 6, sm = p.smile * 4;
  S.decal(mo, `<path d="M-8 ${-sm * 0.5}Q0 ${op + 2 + sm * 0.6} 8 ${-sm * 0.5}Q0 ${-1.5 - op * 0.3} -8 ${-sm * 0.5}Z" fill="${op > 1 ? '#4a0c18' : A.lip}" stroke="#5a1424" stroke-width="1.2" stroke-linejoin="round"/>${p.snarl > 0.4 ? `<path d="M-4 0l1.2 4l1.2 -4M2.4 0l1.2 4l1.2 -4" fill="#fff"/>` : ''}`, 26, 0.02);
  void t;
}

function build(c: BuildCtx) {
  const { S, sk, p, t, drag: dr } = c;
  const sw = (i: number, a = 1) => Math.sin(t * 0.08 - i * 0.7) * a;
  // tail
  const ctl = tailCtl(c);
  const sp = spline3(ctl, 5);
  const radii = sp.map((_, i) => 21 * Math.pow(1 - i / (sp.length - 1), 0.8) + 2.5);
  const T = S.tube(sp, radii, { c: A.scale, lw: 2, bias: -12, seg: 2, shadeAmt: 1.2 });
  let m = '';
  for (let i = 3; i < T.length - 3; i += 2) { const s = T[i], d = Math.hypot(s.nx, s.ny) || 1; const k = s.r * 0.92;
    m += `<path d="M${s.x + s.nx * k} ${s.y + s.ny * k}Q${s.x - s.ny * k * 0.5} ${s.y + s.nx * k * 0.5 + 0} ${s.x - s.nx * k} ${s.y - s.ny * k}" fill="none" stroke="${A.scaleDk}" stroke-width="1.4" stroke-opacity=".75"/>`;
    if (i % 4 === 1) m += `<circle cx="${s.x}" cy="${s.y}" r="${Math.max(0.8, s.r * 0.12)}" fill="${A.gold}" fill-opacity=".85"/>`; void d; }
  S.add(T.reduce((a, b) => a + b.z, 0) / T.length - 11.8, m);
  // belly stripe along inner edge
  const bel = S.tube(sp.slice(0, Math.floor(sp.length * 0.7)), radii.map((r) => r * 0.34), { c: A.belly, lw: 0, bias: -11.5, seg: 1, shade: false });
  void bel;
  // cape (lapis veil)
  const capeTop = [toW(sk.chest, [-8, 26, 22]), toW(sk.chest, [-12, 32, 0]), toW(sk.chest, [-8, 26, -22])];
  const hemv = [0, 1, 2, 3, 4].map((i) => add(toW(sk.pelvis, [-26 - sw(i, 3), -30 - (i % 2) * 10, -34 + i * 17]), [dr[0] * 18, 0, dr[2] * 12 + sw(i, 4)]));
  S.poly([...capeTop, ...hemv.reverse()], { c: A.lapis, lw: 1.6, bias: -14 }, true);
  // torso (skin) + bodice
  const frs = [sk.pelvis, sk.spine, sk.chest, sk.neckF];
  S.tube([sk.pelvis.o, sk.spine.o, add(sk.chest.o, mul(sk.chest.y, 6)), sk.neckF.o], [[16, 12], [12.5, 9.5], [19, 12.5], [8, 7]], { c: A.skin, lw: 1.8 }, frs);
  S.tube([sk.spine.o, add(sk.chest.o, mul(sk.chest.y, 10))], [[14.5, 11], [20.5, 14]], { c: A.linen, lw: 1.6, bias: 0.3 }, [sk.spine, sk.chest]);
  for (const sd of [1, -1]) S.ell(toW(sk.chest, [9, 8, sd * 8.5]), sk.chest, [8.4, 7.6, 8.4], { c: A.gold, lw: 1.3, bias: 0.8 });
  S.tube([toW(sk.chest, [-1, 28, -21]), toW(sk.chest, [10, 25, 0]), toW(sk.chest, [-1, 28, 21])], [4.4, 4.4, 4.4], { c: A.gold, lw: 1.3, bias: 0.9, seg: 4 });
  for (let i = 0; i < 5; i++) S.ell(toW(sk.chest, [10 - Math.abs(i - 2) * 1.2 + 2, 22 - Math.abs(i - 2) * 0.8, (i - 2) * 7]), null, [2.2, 2.2, 2.2], { c: i === 2 ? '#3dd68a' : A.lapis, lw: 0.8, bias: 1 });
  S.ell(add(sk.pelvis.o, mul(sk.pelvis.y, 8)), sk.pelvis, [17, 5.5, 14], { c: A.gold, lw: 1.3, bias: 0.8 });
  // hip drape: gold-fringed apron over the tail root
  S.poly([toW(sk.pelvis, [9, 4, -15]), toW(sk.pelvis, [9, 4, 15]), add(toW(sk.pelvis, [11, -12, 11]), [dr[0] * 8 + sw(1, 2), 0, 0]), add(toW(sk.pelvis, [12, -17, 0]), [dr[0] * 8 + sw(2, 2), 0, 0]), add(toW(sk.pelvis, [11, -12, -11]), [dr[0] * 8 + sw(3, 2), 0, 0])], { c: A.crimson, lw: 1.4, bias: 0.7 }, true);
  // neck, head, hair
  S.tube([sk.neckF.o, add(sk.head.o, mul(sk.head.y, 4))], [7.2, 6.4], { c: A.skin, lw: 1.5, bias: 1 });
  snakes(c);
  face(c);
  // arms
  const arm = (k: 'l' | 'r') => {
    const a = sk.arm[k];
    S.ell(a.s, sk.chest, [10.5, 10, 10.5], { c: A.gold, lw: 1.4, bias: 3.1 });
    S.tube([a.s, a.e, a.w], [8.4, 6.6, 5], { c: A.skin, lw: 1.6, bias: 3 });
    const fa = S.tube([madd(a.e, norm(sub(a.w, a.e)), 8), madd(a.w, norm(sub(a.w, a.e)), -4)], [6.8, 5.4], { c: A.gold, lw: 1.3, bias: 3.2 });
    void fa;
    S.tube([a.s, madd(a.s, norm(sub(a.e, a.s)), 20)], [9.2, 8.2], { c: A.scale, lw: 1.3, bias: 3.15 });
    const up = norm(cross(a.dir, sk.chest.z)), sd = norm(cross(a.dir, up));
    S.ell(madd(a.w, a.dir, 5), null, [6.2, 6.5, 4], { c: A.skin, lw: 1.2, bias: 3.3 });
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * 2.7, b0 = madd(madd(a.w, a.dir, 8), sd, off), b1 = madd(madd(b0, a.dir, 8), up, -1 - (p.cl ?? 0) * 3), tp = madd(madd(b1, a.dir, 7), up, -1 - (p.cl ?? 0) * 4);
      S.tube([b0, b1, tp], [2.2, 1.8, 1.2], { c: A.skin, lw: 0.9, bias: 3.4, shade: false });
      S.tube([tp, madd(tp, a.dir, 3.5)], [1.4, 0.3], { c: A.gold, lw: 0.6, bias: 3.5, shade: false });
    }
  };
  arm('r'); arm('l');
  harpe(c);
  if (c.damage > 0.05) { const sf = S.surf(sk.chest.o, sk.chest, [20, 28, 22], -18, 4); S.decal(sf, `<path d="M-8 -12l5 9l-4 6l6 8" stroke="#7a1d2d" stroke-width="${1.5 + c.damage * 2}" fill="none"/>`, 1.2, 0.05); }
}

function sockets(c: BuildCtx): Record<string, V3> {
  const { sk, p } = c; const hf = sk.head, w = sk.weapon, L = p.wl || 1;
  const tl = tailCtl(c);
  return {
    weapon_tip: add(add(w.o, mul(w.y, 124 * L)), mul(w.x, 60 * L)), weapon_blade: add(add(w.o, mul(w.y, 90 * L)), mul(w.x, 20 * L)), weapon_base: madd(w.o, w.y, -16),
    fx_eyes: toW(hf, [16, 0, 0]), fx_mouth: toW(hf, [15, -12, 0]), fx_chest: toW(sk.chest, [12, 6, 0]), fx_hair: toW(hf, [-6, 24, 0]), fx_tail_tip: tl[tl.length - 1],
    fx_hand_l: sk.arm.l.tip, fx_hand_r: sk.arm.r.tip, fx_back: toW(sk.chest, [-18, 10, 0]), ground_tail: [p.px, 0, p.pz],
  };
}

export const medusa: CharacterDef = {
  meta: {
    id: 'medusa', name: 'Medusa', nameVi: 'Nữ yêu rắn Medusa', role: 'hunter', version: 'v001', origin: 'Greek mythology — original interpretation',
    archetype: 'Serpent-haired gorgon sorceress', heightPx: 232, rigType: 'lamia: humanoid upper body + spline serpent tail (no legs) + 13 independent snake hair chains',
    description: 'Regal, severe gorgon with olive skin, emerald-scaled tail, ornate gold-and-lapis garments, a diadem, slit-pupil eyes that glow when she gazes, and thirteen living snakes with independent behaviour.',
    loreStatus: 'proposed', notes: ['Abilities are proposed lore pending owner approval.', 'Original interpretation; not derived from any commercial adaptation.'],
  },
  prop: PROP, rest: REST, clips: CLIPS, expressions: EXPRESSIONS, abilities: ABILITIES,
  weapons: [{ id: 'bronze-harpe', label: 'Bronze harpe sickle-sword', length: 124 }],
  palette: PAL as unknown as Record<string, string>, build, sockets, portrait: { socket: 'head', size: 190, az: 24, dy: -4 }, stage: { height: 232, centerY: 116 }, defaultClip: 'idle', weaponLen: 124,
};
