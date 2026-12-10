// WENDIGO v001 — construction: emaciated frost-rimed body, antlered skull face, bone glaive.
import { BuildCtx, CharacterDef } from '../../core/types';
import { PAL, PROP, REST, EXPRESSIONS } from './rig';
import { CLIPS } from './clips';
import { ABILITIES } from './abilities';
import { V3, add, madd, mul, toW, dirW, norm, cross, sub, eul, child, Frame } from '../../core/math3';
import { tufts, Scene } from '../../core/scene';
import { rng } from '../../../../core/math';

const sg = (v: number, k = 1) => (v < 0 ? -1 : 1) * k;
void sg;

function fang(S: Scene, base: V3, dir: V3, side: V3, len: number, w: number, col: string) {
  const a = madd(base, side, w), b = madd(base, side, -w), t = madd(base, dir, len);
  S.poly([a, t, b], { c: col, lw: 0.7, shade: false, bias: 1.2 }, false);
}

function drawWeapon(c: BuildCtx) {
  const { S, sk, p } = c;
  const L = p.wl || 1;
  if (c.weapon === 'none') return;
  let o: V3, y: V3, x: V3, z: V3;
  if (c.weapon === 'stowed') {
    const ch = sk.chest;
    o = toW(ch, [-26, -70, -14]); y = norm(dirW(ch, [0.15, 1, 0.45])); x = norm(cross(y, [0, 0, 1])); z = norm(cross(x, y));
  } else { o = sk.weapon.o; y = sk.weapon.y; x = sk.weapon.x; z = sk.weapon.z; }
  const W = (a: number, b: number, d = 0): V3 => add(add(o, mul(y, b)), add(mul(x, a), mul(z, d)));
  const len = 150 * L;
  // bone shaft with lashings
  S.tube([W(0, -62), W(0, 0), W(0, len * 0.6), W(0, len)], [4.2, 4.6, 4, 3.4], { c: '#cfc8b4', lw: 1.5, bias: 2 });
  for (const t of [-40, 10, len * 0.5, len - 8]) S.tube([W(0, t - 3), W(0, t + 3)], [5.2, 5.2], { c: '#4b3a2c', lw: 1, bias: 2.2, cap: false });
  // curved antler-blade
  const blade: V3[] = [W(0, len - 10), W(6, len + 6), W(22, len + 20), W(36, len + 46), W(28, len + 76), W(12, len + 54), W(6, len + 30), W(-4, len + 14)];
  S.poly(blade, { c: '#e9efe9', lw: 1.6, bias: 2.4 }, true);
  S.poly([W(7, len + 8), W(22, len + 28), W(32, len + 52), W(20, len + 46), W(10, len + 26)], { c: '#9fe6ff', lw: 0, bias: 2.6, op: 0.55, shade: false }, true);
  // spurs
  S.tube([W(2, len * 0.9), W(-22, len * 0.9 + 18), W(-30, len * 0.9 + 44)], [3.2, 2.2, 0.4], { c: '#e2e7df', lw: 1.1, bias: 2.1 });
  S.tube([W(0, -62), W(0, -78)], [3.4, 0.6], { c: '#e2e7df', lw: 1, bias: 2.1 });
  // frost on the blade
  const r = rng(4);
  let s = '';
  for (let i = 0; i < 9; i++) { const q = S.P(W(6 + r() * 26, len + 6 + r() * 64)); s += `<path d="M${q.x} ${q.y}l${2 + r() * 3} ${-6 - r() * 7}l2 ${6}z" fill="#f2fdff" fill-opacity=".9"/>`; }
  S.add(S.P(W(20, len + 40)).z + 3, s);
}

function drawFace(c: BuildCtx, hc: V3, hf: Frame, sk: BuildCtx['sk']) {
  const { S, p } = c;
  const ax: V3 = [26, 23, 20];
  const gl = PAL.glow;
  for (const side of [1, -1]) {
    const lon = side * 62 + 0, lat = 6;
    const sf = S.surf(hc, hf, ax, lon, lat);
    const open = Math.max(0.15, p.eye), slant = -p.brow * 22;
    const wob = 1 + Math.sin(c.t * 0.09 + side) * 0.04;
    const h = 9.5 * open;
    const sock = `<g transform="rotate(${side * slant * -1})"><ellipse rx="8.5" ry="${h + 2}" fill="#06080d" stroke="#2a3038" stroke-width="2"/><ellipse cx="0" cy="${h * 0.15}" rx="${6.2 * wob}" ry="${h * 0.7}" fill="#0a0f16"/></g>`;
    const gp = `<circle cx="${p.gx * 2}" cy="${p.gy * 2}" r="${13 * p.pup}" fill="${S.glow(gl)}"/><ellipse cx="${p.gx * 2}" cy="${p.gy * 2}" rx="${2.9 * p.pup}" ry="${Math.max(1, 3.8 * open * p.pup)}" fill="#f2feff"/>`;
    S.decal(sf, sock + gp, 26, 0.02);
  }
  // brow ridges (bone) over sockets
  for (const side of [1, -1]) {
    const sf = S.surf(hc, hf, ax, side * 62, 22);
    S.decal(sf, `<path d="M${-9 * side} ${5 + p.brow * -3}Q0 ${-4 - p.brow * 4} ${9 * side} ${(5 + p.brow * 4) * 1}" fill="none" stroke="${PAL.boneDk}" stroke-width="3.2" stroke-linecap="round"/>`, 27, 0.02);
  }
  // cracks in skull
  const cr = S.surf(hc, hf, ax, 20, 50);
  S.decal(cr, `<path d="M-4 -10l5 7l-4 6l6 8M3 -3l9 2" stroke="#59605b" stroke-width="1.4" fill="none" stroke-linecap="round"/>`, 0.7, 0.1);
  void sk;
}

function build(c: BuildCtx) {
  const { S, sk, p, t, drag } = c;
  const A = PAL;
  const sw = (i: number, a = 1) => Math.sin(t * 0.07 - i * 0.7) * a;
  const hf = sk.head, hc = sk.headC;

  // ---- back layer: pelt-cloak & hair & far antler ----
  const cloakTop = [toW(sk.chest, [-8, 30, 26]), toW(sk.chest, [-12, 42, 0]), toW(sk.chest, [-8, 30, -26])];
  const dr = drag;
  const hem = (i: number, n: number): V3 => {
    const u = i / (n - 1);
    const o = toW(sk.pelvis, [-10 - 8 * Math.sin(u * 3), -88 - (i % 2) * 26 - 10 * Math.sin(i * 2.1), (u - 0.5) * 70]);
    return add(o, [dr[0] * 14 + sw(i, 4), sw(i * 1.7, 3), dr[2] * 10]);
  };
  const cloak: V3[] = [...cloakTop];
  const n = 9;
  for (let i = 0; i < n; i++) cloak.push(hem(n - 1 - i, n));
  S.poly(cloak, { c: A.cloth, lw: 1.6, bias: -24, shadeAmt: 1 }, true);
  const edgeCloak = cloak.slice(3);
  S.line(edgeCloak, A.frost, 1.6, S.P(sk.pelvis.o).z - 23, 0.8, '2 5');

  // hair / moss strands from skull back
  for (let i = 0; i < 9; i++) {
    const side = (i % 3) - 1;
    const base = toW(hf, [-14, 20 - Math.floor(i / 3) * 8, side * 10]);
    const pts: V3[] = [base];
    let q = base;
    for (let k = 1; k <= 7; k++) {
      q = add(q, [-3 + dr[0] * 2.2 + sw(i + k, 2.2), -11 - k * 0.6 + dr[1] * 1.2, side * 3 + dr[2] * 2 + sw(i * 1.3 + k, 1.6)]);
      pts.push(q);
    }
    S.tube(pts, [3.4, 3.2, 2.8, 2.4, 2, 1.5, 1, 0.3], { c: A.hair, lw: 0.9, bias: -9, shade: i % 2 === 0 });
  }

  // ---- legs ----
  if (sk.leg) {
    for (const k of ['r', 'l'] as const) {
      const g = sk.leg[k];
      const T = S.tube([g.hip, g.knee, g.hock, add(g.ball, [0, 2, 0]), add(g.toe, [0, 1, 0])], [12.5, 8.5, 6.5, 6, 3.4], { c: A.skin, lw: 1.7, bias: k === 'l' ? 0.5 : 0 });
      tufts(S, T, { c: A.frost, c2: A.ice, every: 6, len: 7, w: 0.25, flow: 0.3, seed: k === 'l' ? 3 : 8, skip: 0.45, from: 0.3, to: 0.9 });
      S.ell(g.knee, null, [5.6, 5.6, 5.6], { c: A.boneDk, lw: 1.3, bias: 1.2 });
      // toe claws
      for (const d of [-5, 0, 5]) {
        const tz = add(g.toe, [0, 0, d * (k === 'l' ? 1 : 1)]);
        S.tube([add(g.ball, [0, 2, d * 0.9]), tz, madd(tz, g.fwd, 8)], [3.2, 2.4, 0.4], { c: A.claw, lw: 1, bias: 1 });
      }
    }
  }
  // far arm first (z sorting handles most; explicit order for equal depth)
  const arm = (k: 'l' | 'r') => {
    const a = sk.arm[k];
    const side = k === 'l' ? 1 : -1;
    const T = S.tube([a.s, a.e, a.w, madd(a.w, a.dir, 6)], [10.5, 7, 5.8, 5], { c: A.skin, lw: 1.7, bias: 3 });
    tufts(S, T, { c: A.frost, c2: A.ice, every: 5, len: 8, w: 0.22, flow: 0.25, seed: side + 5, skip: 0.4, from: 0.05, to: 0.6 });
    S.ell(a.e, null, [5.2, 5.2, 5.2], { c: A.boneDk, lw: 1.2, bias: 3.5 });
    // spidery hand
    const up = norm(cross(a.dir, sk.chest.z));
    const sd = norm(cross(a.dir, up));
    S.ell(madd(a.w, a.dir, 7), null, [9, 9, 6], { c: A.skin, lw: 1.3, bias: 3.6 });
    const curl = p.cl ?? 0;
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * 3.8;
      const b0 = madd(madd(a.w, a.dir, 11), sd, off);
      const b1 = madd(madd(b0, a.dir, 13), up, -2 - curl * 8);
      const b2 = madd(madd(b1, a.dir, 11), up, -5 - curl * 10);
      const tp = madd(madd(b2, a.dir, 10), up, -7 - curl * 9);
      S.tube([b0, b1, b2], [3.1, 2.4, 1.9], { c: A.skin, lw: 1.1, bias: 3.8, shade: false });
      S.tube([b2, tp], [2.1, 0.2], { c: A.claw, lw: 0.9, bias: 3.9 });
    }
  };
  // ---- torso ----
  const frs = [sk.pelvis, sk.spine, sk.chest, sk.neckF];
  const tpts = [sk.pelvis.o, sk.spine.o, add(sk.chest.o, mul(sk.chest.y, 8)), sk.neckF.o];
  const TT = S.tube(tpts, [[19, 14], [15, 11], [26, 16], [13, 10]], { c: A.skin, lw: 1.9, bias: 0 }, frs);
  tufts(S, TT, { c: A.frost, c2: A.ice, every: 7, len: 7, w: 0.25, flow: 0.2, seed: 2, skip: 0.5, from: 0.2, to: 0.95 });
  S.ell(add(sk.pelvis.o, mul(sk.pelvis.y, -4)), sk.pelvis, [20, 15, 21], { c: A.skinDk, lw: 1.7, bias: -1 });
  // ribcage lines & spine ridge
  const rc = add(sk.chest.o, mul(sk.chest.y, 4));
  for (let i = 0; i < 6; i++) {
    const yy = -14 + i * 7.5, rr = 1 - Math.abs(i - 2.4) * 0.05;
    const fr: V3[] = [], bk: V3[] = [];
    for (let a = -76; a <= 76; a += 19) {
      const ar = (a * Math.PI) / 180;
      fr.push(toW({ ...sk.chest, o: rc }, [Math.cos(ar) * 17 * rr + 1, yy - Math.abs(a) * 0.05, Math.sin(ar) * 24 * rr]));
    }
    S.line(fr, A.skinDk, 3.4, undefined, 0.95);
    S.line(fr.map((q) => add(q, [0, 1.8, 0])), A.bone, 1.5, undefined, 0.75);
  }
  for (let i = 0; i < 8; i++) {
    const q = toW({ ...sk.spine, o: sk.pelvis.o }, [-13 - Math.sin(i * 0.45) * 1.5, 8 + i * 9, 0]);
    const qd = S.P(q);
    S.add(qd.z - 0.5, `<ellipse cx="${qd.x}" cy="${qd.y}" rx="4" ry="3" fill="${A.bone}" stroke="${A.skinDk}" stroke-width="1.2"/>`);
  }
  // shoulders: bony pauldrons with frost crystals
  for (const side of [1, -1]) {
    const sp = toW(sk.chest, [0, PROP.shH + 2, side * 27]);
    S.ell(sp, sk.chest, [12, 11, 12], { c: A.boneDk, lw: 1.5, bias: 2.4 });
    for (let i = 0; i < 4; i++) {
      const dd = norm(add(add(mul(sk.chest.y, 1), mul(sk.chest.z, side * (0.5 + i * 0.2))), mul(sk.chest.x, -0.3 + i * 0.3)));
      S.tube([madd(sp, dd, 8), madd(sp, dd, 18 + i * 4 - Math.abs(i - 1) * 2)], [3.2, 0.3], { c: A.frost, lw: 0.9, bias: 2.6, shade: false });
    }
  }
  // loincloth tatters
  const lc = [-1, 0, 1, 2].map((i) => {
    const base = toW(sk.pelvis, [4, -8, -18 + (i + 1) * 12]);
    const tip = add(toW(sk.pelvis, [8, -62 - (i % 2) * 14, -18 + (i + 1) * 12]), [dr[0] * 10 + sw(i, 3), 0, dr[2] * 8]);
    return [base, tip];
  });
  lc.forEach(([a, b]) => S.tube([a, add(mul(add(a, b), 0.5), [3, 0, 0]), b], [3.6, 3, 0.5], { c: A.cloth, lw: 1.1, bias: 1.4 }));

  // ---- neck, head ----
  const nk = S.tube([sk.neckF.o, madd(sk.neckF.o, sk.neckF.y, 12), add(hf.o, mul(hf.y, 4))], [8.2, 7, 7.6], { c: A.skin, lw: 1.6, bias: 1 });
  tufts(S, nk, { c: A.frost, every: 5, len: 5, w: 0.25, skip: 0.5, seed: 9 });
  // antlers (far/near by projection), jagged frost
  const antler = (side: number) => {
    const m = (a: number, b: number, d: number) => toW(hf, [a, b, d * side]);
    const beam = [m(-4, 22, 10), m(-10, 38, 18), m(-16, 54, 22), m(-8, 72, 22), m(8, 86, 18), m(22, 92, 12)];
    const rd = [5.2, 4.6, 4, 3.2, 2.6, 0.9];
    const T = S.tube(beam, rd, { c: A.bone, lw: 1.5, bias: side > 0 ? 0 : 0, seg: 6 });
    tufts(S, T, { c: A.frost, c2: A.ice, every: 3, len: 7, w: 0.2, flow: 0.1, seed: side + 20, skip: 0.2 });
    const tine = (from: V3, pts: V3[], r: number[]) => { S.tube([from, ...pts], r, { c: A.bone, lw: 1.2, bias: 0.2 }); };
    tine(beam[1], [m(-6, 52, 34), m(2, 68, 38)], [3.6, 2.6, 0.5]);
    tine(beam[2], [m(-22, 70, 34), m(-26, 88, 32)], [3.4, 2.4, 0.5]);
    tine(beam[3], [m(-2, 92, 34), m(2, 108, 36)], [3.2, 2.2, 0.5]);
    tine(beam[4], [m(14, 106, 26), m(24, 118, 24)], [2.8, 2, 0.5]);
    tine(beam[0], [m(-20, 16, 24), m(-30, 6, 28)], [3.5, 2.2, 0.4]);
  };
  antler(-1); antler(1);
  // skull
  S.ell(hc, hf, [26, 23, 20], { c: A.bone, lw: 1.8, bias: 2 });
  // elongated muzzle + upper jaw
  const mz = [madd(hc, hf.x, 8), madd(add(hc, mul(hf.y, -2)), hf.x, 30), madd(add(hc, mul(hf.y, -6)), hf.x, 52)];
  S.tube(mz, [11, 8.5, 5], { c: A.bone, lw: 1.7, bias: 2.6 });
  // jaw
  const jawA = c.p.mouth * 46;
  const hinge = toW(hf, [-2, 4, 0]);
  const jdir = (deg: number) => norm(dirW(hf, eul([1, 0, 0], deg, 0, 0)));
  const jd = jdir(jawA);
  const jw = [madd(hinge, hf.y, -4), madd(add(hinge, mul(hf.y, -6)), jd, 26), madd(add(hinge, mul(hf.y, -9)), jd, 50)];
  const gape = c.p.mouth;
  if (gape > 0.15) S.poly([madd(mz[1], hf.y, -8), madd(mz[2], hf.y, -6), jw[2], jw[1], jw[0]], { c: A.gum, lw: 0, bias: 2.2, shade: false }, false);
  S.tube(jw, [8, 6, 3.6], { c: A.boneDk, lw: 1.6, bias: 2.7 });
  // teeth
  const s2 = hf.z;
  for (let i = 0; i < 5; i++) {
    const u = i / 4;
    for (const sd of [1, -1]) {
      const tb = madd(add(madd(hc, hf.x, 14 + u * 36), mul(hf.y, -9 - u * 5)), s2, sd * (8 - u * 4.5));
      fang(S, tb, norm(add(mul(hf.y, -1), mul(hf.x, 0.1))), hf.x, 5 + (i % 2) * 3 + p.snarl * 3, 1.2, '#f1efe2');
      const lb = madd(add(madd(hinge, jd, 12 + u * 36), mul(hf.y, -6 - u * 3)), s2, sd * (7 - u * 4));
      fang(S, lb, norm(add(mul(hf.y, 1), mul(hf.x, 0.1))), hf.x, 4 + ((i + 1) % 2) * 3 + p.snarl * 2, 1.1, '#e5e3d3');
    }
  }
  // nostril & muzzle crack
  const nz = S.P(add(madd(hc, hf.x, 51), mul(hf.y, -2)));
  S.add(nz.z + 4, `<ellipse cx="${nz.x}" cy="${nz.y}" rx="2.2" ry="1.4" fill="#10141a"/>`);
  drawFace(c, hc, hf, sk);
  // frost cracks on head
  const fr = rng(11);
  let fs = '';
  for (let i = 0; i < 6; i++) { const q = S.P(madd(add(hc, mul(hf.y, 14)), hf.x, -8 + fr() * 14)); fs += `<path d="M${q.x} ${q.y}l${(fr() - 0.5) * 8} ${-5 - fr() * 6}l2.5 5z" fill="#f4feff"/>`; }
  S.add(S.P(hc).z + 3, fs);

  // arms (drawn after torso; depth sort places far arm behind)
  arm('r'); arm('l');
  drawWeapon(c);

  // damage: frost cracks / wounds on chest
  if (c.damage > 0.05) {
    const sfc = S.surf(add(sk.chest.o, mul(sk.chest.y, 2)), sk.chest, [18, 28, 24], -20, 5);
    S.decal(sfc, `<path d="M-8 -14l6 10l-5 7l8 9l-3 9" stroke="${A.wound}" stroke-width="${2 + c.damage * 2}" fill="none" stroke-linecap="round"/><path d="M-8 -14l6 10l-5 7l8 9l-3 9" stroke="${A.glow}" stroke-width="1" fill="none" stroke-opacity=".8"/>`, 1.2, 0.05);
  }
}

function sockets(c: BuildCtx): Record<string, V3> {
  const { sk, p } = c;
  const L = p.wl || 1, w = sk.weapon;
  const hf = sk.head;
  return {
    weapon_tip: madd(w.o, w.y, 236 * L), weapon_base: madd(w.o, w.y, -78), weapon_blade: add(madd(w.o, w.y, 190 * L), mul(w.x, 26)),
    fx_eyes: toW(hf, [18, 28, 0]), fx_mouth: toW(hf, [48, 6, 0]), fx_chest: toW(sk.chest, [10, 8, 0]), fx_back: toW(sk.chest, [-22, 10, 0]),
    fx_claw_l: sk.arm.l.tip, fx_claw_r: sk.arm.r.tip, fx_antler_l: toW(hf, [8, 92, 12]), fx_antler_r: toW(hf, [8, 92, -12]),
    fx_aura: add(sk.root, [0, 4, 0]),
  };
}

export const wendigo: CharacterDef = {
  meta: {
    id: 'wendigo', name: 'Wendigo', nameVi: 'Quỷ đói băng giá', role: 'hunter', version: 'v001', origin: 'Original fantasy wilderness hunger-spirit (inspired by generic winter-hunger folklore; no sacred regalia or cultural imagery used)',
    archetype: 'Emaciated winter stalker', heightPx: 330, rigType: 'tall emaciated stalker biped (extended limbs, antlered skull, frost layers)',
    description: 'Elongated, starved silhouette with ash-blue skin stretched over ribs, frost crystal growth, an elk-antlered skull and hollow glowing eyes. Moves in a patient, unsettling stalk then explodes into a long-limbed lope.',
    loreStatus: 'proposed', notes: ['Ability set is proposed lore pending owner approval.', 'Design is an original fantasy interpretation; it intentionally avoids Indigenous regalia, patterns or ceremony.'],
  },
  prop: PROP, rest: REST, clips: CLIPS, expressions: EXPRESSIONS, abilities: ABILITIES,
  weapons: [{ id: 'boneglaive', label: 'Hollow-Hunger bone glaive', length: 300 }],
  palette: PAL, build, sockets,
  portrait: { socket: 'head', size: 250, az: 32, dy: -12 },
  stage: { height: 330, centerY: 165 }, defaultClip: 'idle', weaponLen: 300,
};
void sub; void child;
