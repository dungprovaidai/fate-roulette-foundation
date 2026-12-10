// CÚ CHULAINN — v001 (proposed design, NOT approved). Original interpretation of the Irish hero as a lean, explosive
// spear-dancer: bare-chested woad-tattooed athlete, crimson léine wrap, teal wool trews, bronze torque, braided black hair.
import { DEFAULT_PROP, HPose, Proportions, solveHumanoid } from '../../../../engine/studio/humanoid';
import { BuildCtx, CharacterModule, Evaluated, registerCharacter } from '../../../../engine/studio/character';
import { V, V3, add, fp, frameOf, mul, norm, sub, proj, Frame } from '../../../../engine/studio/math3';
import { M, Ring, bandCurve, glow, loft, loftCurve, mix, rgba, ringAt, solid, strokeCurve, ribbon, darken, lighten } from '../../../../engine/studio/paint';
import { addHead, DEFAULT_HEAD, FaceDesign, HeadShape } from '../../../../engine/studio/face';
import { arm, balls, boot, capsule, hand, leg, limb, plate, spineRing, torsoRings, trailChain } from '../../../../engine/studio/body';
import { braid, hairMass, headBand, sheet } from '../../../../engine/studio/hair';
import { sheathWeapon, weaponPt } from '../../../../engine/studio/weaponkit';
import { GAE_BOLG, drawGaeBolg } from './weapon';
import { clips } from './clips';
import { abilities } from './abilities';

export const proportions: Proportions = { ...DEFAULT_PROP, legU: 54, legL: 56, footL: 27, hipW: 8.6, waist: 19, chestLen: 37, shW: 21, shDrop: 3.5, neckL: 9, headR: 13.2, armU: 33.5, armL: 31, handR: 5.6 };
const P = proportions;

const skin = M('#d9a07e', { shadow: '#9a5558', light: '#f6cfa6', outline: '#5a2832' });
const tunic = M('#9c2338', { shadow: '#4a0d2c', light: '#dd5a62', outline: '#2a0a1c' });
const trews = M('#2e4650', { shadow: '#141f33', light: '#58808a', outline: '#0e1624' });
const leather = M('#6e4328', { shadow: '#2e1620', light: '#b0794a', outline: '#1e0e12' });
const bronze = M('#b87b2e', { light: '#ffdc8c', shadow: '#5a2d1a', outline: '#2a120c' });
const gold = M('#e0b03e', { light: '#fff0a8', shadow: '#8a4e1c', outline: '#3a1c0c' });
const cloakM = M('#173a3c', { shadow: '#0a1a2c', light: '#357a70', outline: '#07121c' });
const hairM = M('#2b1a20', { shadow: '#100816', light: '#8a523c', outline: '#0a050e' });
const WOAD = '#2a4fa6';

export const headShape: HeadShape = { ...DEFAULT_HEAD, chin: 0.6, chinDrop: 1.16, jawW: 0.6, cheek: 0.7, nose: 0.22 };
const face: FaceDesign = {
  skin, mouthLat: -38, lip: '#a85048', blush: '#e0705a',
  eye: { iris: '#c99622', iris2: '#fff0a0', sclera: '#f4ead8', lash: '#1a0c14', w: 1.0, h: 1.0, slant: 0.12, lon: 25, lat: 4, ringed: true },
  brow: { color: '#1c0e14', w: 1.05, thick: 1.5, lat: 0.3 },
  extra: (c) => {
    // woad war-stripes across the right cheek + scar through the left brow
    c.at(44, -14, (g) => { g.strokeStyle = WOAD; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.lineWidth = 0.05; g.beginPath(); g.moveTo(-0.16 + i * 0.1, 0.2); g.lineTo(0.06 + i * 0.1, -0.16); g.stroke(); } });
    c.at(-27, 17, (g) => { g.strokeStyle = rgba('#7a2a30', 0.85); g.lineWidth = 0.03; g.beginPath(); g.moveTo(-0.05, 0.22); g.lineTo(0.04, -0.2); g.stroke(); g.strokeStyle = rgba('#f0b4a0', 0.5); g.lineWidth = 0.015; g.stroke(); });
    const d = (c as any).damage ?? 0;
    if (d > 0.25) c.at(-12, 38, (g) => { g.strokeStyle = rgba('#b01828', 0.85); g.lineWidth = 0.045; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0.3); g.quadraticCurveTo(0.08, 0.0, 0.03, -0.5); g.stroke(); });
  },
};

const mapEv = (pose: HPose, sol: any): Evaluated => ({ pose, sol, time: 0 });
export const solve = (pose: HPose, ctx: { weapon: string }) => {
  const sol = solveHumanoid(P, pose, { grip: ctx.weapon === 'drawn' ? 1 : 0, span: GAE_BOLG.span });
  if (ctx.weapon === 'sheathed') sheathWeapon(sol, GAE_BOLG, V(-15, -6, -7), V(-0.22, 1, 0.34));
  return mapEv(pose, sol);
};

export function build(c: BuildCtx) {
  const { sc, rc, sol } = c;
  const j = sol.j;
  const fr = c.fx.abilityId === 'battle-frenzy' ? Math.min(1, (c.fx.params.glow as number) ?? 0) : 0;
  const mus = 1 + 0.16 * fr;
  const R = P.headR;
  const hF: Frame = { ...sol.frames.head, o: j.head };
  const dmg = c.damage;
  (c as any).damage = dmg;
  // ------------------------------------------------ cloak (back layer)
  const cf = sol.frames.chest;
  const ancL = (ev: Evaluated) => fp(ev.sol.frames.chest, -9, P.chestLen - 5, -(P.shW - 3));
  const ancR = (ev: Evaluated) => fp(ev.sol.frames.chest, -9, P.chestLen - 5, P.shW - 3);
  const ancM = (ev: Evaluated) => fp(ev.sol.frames.chest, -11, P.chestLen - 6, 0);
  const fall = norm(V(-0.35 - fr * 0.4, -1 + fr * 0.8, 0));
  const kw = { lag: 0.05, sway: 0.7, fall, drag: 1.0 };
  const cl = trailChain(c, ancL, 6, 17, { ...kw, phase: 0 }), cr = trailChain(c, ancR, 6, 17, { ...kw, phase: 1.3 }), cmid = trailChain(c, ancM, 6, 19, { ...kw, phase: 0.6 });
  sheet(sc, rc, cl, cmid, cloakM, { bias: 3, folds: 2, ragged: 3 });
  sheet(sc, rc, cmid, cr, cloakM, { bias: 3, folds: 2, ragged: 3 });
  // ------------------------------------------------ hair (back mass + braids)
  hairMass(sc, rc, hF, R, hairM, { k: 1.1 + 0.05 * fr, bias: 3.5 });
  const rise = fr;
  const braidAnch = (kx: number, kz: number) => (ev: Evaluated) => fp({ ...ev.sol.frames.head, o: ev.sol.j.head }, -0.78 * R, -0.45 * R + kx * R, kz * R);
  [[0, 0], [-0.1, 0.34], [-0.1, -0.34]].forEach(([kx, kz], i) => {
    const a = braidAnch(kx, kz);
    const pts = trailChain(c, a, 8, 9.5 - i * 0.8, { lag: 0.05, sway: 0.6, phase: i * 1.7, fall: norm(V(-0.3 + rise * -0.2, -1 + rise * 1.7, kz * 0.6)) });
    braid(sc, rc, pts, 3.6 - i * 0.3, 1.5, hairM, { bead: i === 0 ? '#e0b03e' : '#c8443a', beadEvery: 3, bias: 3.6 });
  });
  for (const sd of [-1, 1]) {
    const pts = trailChain(c, (ev) => fp({ ...ev.sol.frames.head, o: ev.sol.j.head }, 0.1 * R, -0.35 * R, sd * 0.88 * R), 6, 7.5, { lag: 0.04, sway: 0.4, phase: sd });
    braid(sc, rc, pts, 2.2, 1.0, hairM, { bead: '#e0b03e', beadEvery: 3, bias: 1.2 });
  }
  // ------------------------------------------------ legs
  for (const s of ['L', 'R'] as const) {
    const [hip, knee, ankle] = leg(sol, s);
    limb(sc, rc, [hip, knee, ankle], [12.4, 8.4, 5.6], trews, { tex: 'hatch' });
    plate(sc, rc, knee, ankle, 0.28, 0.95, 5.9, 5.3, leather, { round: 3, bias: 0.05 });
    boot(sc, rc, sol, s, leather, { shaft: 0.18, width: 6.3 });
  }
  // ------------------------------------------------ torso, tunic, skirt
  const tr = torsoRings(sol, [[0, 15.5 * mus, 10.5], [0.2, 14 * mus, 9.6], [0.48, 17.5 * mus, 11.5], [0.74, 20.3 * mus, 12.4], [0.9, 20.6 * mus, 11.2], [1, 8.6, 7.8]]);
  loft(sc, rc, tr, skin, {
    bias: 0.5, tex: 'none',
    decals: () => {
      // pectoral / abdominal shading lines
      strokeCurve(rc, loftCurve(rc, tr, [[0.8, -8], [0.7, -30], [0.62, -12]], 1.01, 8), skin.shadow, 2.2, 0.8);
      strokeCurve(rc, loftCurve(rc, tr, [[0.8, 8], [0.7, 30], [0.62, 12]], 1.01, 8), skin.shadow, 2.2, 0.8);
      strokeCurve(rc, loftCurve(rc, tr, [[0.62, 0], [0.26, 0]], 1.01, 8), skin.shadow, 1.6, 0.6);
      for (const k of [0.36, 0.46, 0.55]) strokeCurve(rc, loftCurve(rc, tr, [[k, -14], [k, 14]], 1.01, 6), skin.shadow, 1.3, 0.45);
      // woad spirals on both pecs
      for (const th of [-36, 36]) {
        const pts: [number, number][] = [];
        for (let a = 0; a < 17; a++) { const rr = 1 - a / 17; pts.push([0.76 + Math.sin(a * 0.55) * 0.045 * rr, th + Math.cos(a * 0.55) * 9 * rr]); }
        strokeCurve(rc, loftCurve(rc, tr, pts, 1.012, 2), WOAD, 2.0, 0.9);
      }
      if (dmg > 0.5) { strokeCurve(rc, loftCurve(rc, tr, [[0.85, -30], [0.62, -4]], 1.02, 8), '#a0121e', 3.2, 0.9); strokeCurve(rc, loftCurve(rc, tr, [[0.82, -22], [0.6, 6]], 1.02, 8), '#c22a34', 1.6, 0.9); }
      // leather baldric crossing the chest (right shoulder -> left hip) with bronze studs
      const bal = loftCurve(rc, tr, [[0.97, 70], [0.72, 0], [0.3, -72]], 1.03, 10), bal2 = loftCurve(rc, tr, [[0.93, 70], [0.69, 0], [0.26, -72]], 1.03, 10);
      bandCurve(rc, bal, bal2, leather);
      bal.forEach((q, i) => { if (q.vis && i % 4 === 2) { rc.g.fillStyle = gold.base; rc.g.beginPath(); rc.g.arc(q.p.x, q.p.y + 2.5 * rc.view.s * 0.4, 1.6 * rc.view.s * 0.55 + 0.6, 0, 7); rc.g.fill(); } });
    },
  });
  // wrap tunic + hanging léine skirt
  const fP = sol.frames.pelvis;
  const past = c.at(-0.07).sol.frames.pelvis;
  const drift = mul(sub(past.o, fP.o), 0.7);
  const flare = 1 + Math.min(0.5, Math.abs(c.pose.vel) * 0.0012);
  const skirtRing = (y: number, w: number, d: number, k: number): Ring => ({ c: add(fp(fP, -k * 3 * flare, y, 0), mul(drift, k)), ax: mul(fP.z, w * flare), az: mul(fP.x, d * flare) });
  const sk: Ring[] = [skirtRing(-44, 22.5, 16.8, 1), skirtRing(-26, 20.2, 15, 0.7), skirtRing(-8, 17.8, 12.6, 0.3), spineRing(sol, 0, 16.6 * mus, 11.6), spineRing(sol, 0.14, 15.5 * mus, 10.8), spineRing(sol, 0.27, 15.3 * mus, 10.6)];
  loft(sc, rc, sk, tunic, {
    bias: 6, tex: 'hatch',
    decals: () => {
      const hem1 = loftCurve(rc, sk, [[0.0, -180], [0.0, 180]], 1.0, 36), hem2 = loftCurve(rc, sk, [[0.1, -180], [0.1, 180]], 1.0, 36);
      bandCurve(rc, hem1, hem2, gold);
      // knotwork dashes
      for (let i = 0; i < 36; i += 2) { const a = hem1[i], b = hem2[i]; if (a.vis && b.vis) { rc.g.strokeStyle = rgba(gold.shadow, 0.9); rc.g.lineWidth = 1.2; rc.g.beginPath(); rc.g.moveTo(a.p.x, a.p.y); rc.g.lineTo(b.p.x, b.p.y); rc.g.stroke(); } }
      // belt + bronze buckle
      const b1 = loftCurve(rc, sk, [[0.66, -180], [0.66, 180]], 1.02, 36), b2 = loftCurve(rc, sk, [[0.8, -180], [0.8, 180]], 1.02, 36);
      bandCurve(rc, b1, b2, leather);
      const q = loftCurve(rc, sk, [[0.73, 0], [0.73, 0.1]], 1.04, 1)[0];
      if (q.vis) { const r = 4.6 * rc.view.s * 0.6 + 2; rc.g.fillStyle = bronze.base; rc.g.strokeStyle = bronze.outline; rc.g.lineWidth = 1.2; rc.g.beginPath(); rc.g.roundRect(q.p.x - r, q.p.y - r * 0.8, r * 2, r * 1.6, 2); rc.g.fill(); rc.g.stroke(); rc.g.fillStyle = gold.light; rc.g.beginPath(); rc.g.arc(q.p.x, q.p.y, r * 0.35, 0, 7); rc.g.fill(); }
      // tear from damage
      if (dmg > 0.35) strokeCurve(rc, loftCurve(rc, sk, [[0.0, 20], [0.3, 28]], 1.0, 4), '#1a0810', 2.2, 0.8);
    },
  });
  // ------------------------------------------------ neck, torque, arms
  capsule(sc, rc, j.neckBase, j.neck, 5.6, 5.1, skin, { bias: 0.3 });
  capsule(sc, rc, add(j.neckBase, V(0, 1.5, 0)), add(j.neckBase, V(0, 4.2, 0)), 7.4, 7.0, gold, { bias: 0.9, round: 2 });
  for (const s of ['L', 'R'] as const) {
    const [sh, el, wr] = arm(sol, s);
    const side = s === 'L' ? -1 : 1;
    limb(sc, rc, [sh, el, wr], [7.6 * mus, 6.0 * mus, 4.5 * mus], skin, {
      tex: 'none',
      after: () => {
        const g = rc.g;
        // woad armband + spiral
        for (const t of [0.42, 0.52]) { const a = proj(add(sh, mul(sub(el, sh), t)), rc.view); g.strokeStyle = WOAD; g.lineWidth = 2; g.beginPath(); g.arc(a.x, a.y, 5.4 * rc.view.s * 0.8 * mus, 0, 7); g.stroke(); }
        const o = proj(add(sh, mul(sub(el, sh), 0.22)), rc.view);
        g.strokeStyle = WOAD; g.lineWidth = 1.8; g.beginPath();
        for (let a = 0; a < 20; a++) { const rr = (1 - a / 20) * 5.2 * rc.view.s * 0.8, th = a * 0.5 + side; const x = o.x + Math.cos(th) * rr, y = o.y + Math.sin(th) * rr; a ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      },
    });
    capsule(sc, rc, add(sh, V(0, 2, 0)), add(sh, mul(sub(el, sh), 0.2)), 8.1 * mus, 7.6 * mus, skin, { bias: 0.0, lw: 0.1 });
    plate(sc, rc, el, wr, 0.18, 0.98, 5.5, 4.8, leather, {
      round: 2.2, bias: 0.12,
      after: (bb) => { const g = rc.g; g.fillStyle = gold.base; for (let i = 0; i < 3; i++) { const q = proj(add(el, mul(sub(wr, el), 0.3 + i * 0.22)), rc.view); g.beginPath(); g.arc(q.x, q.y, Math.max(1.2, rc.view.s * 0.9), 0, 7); g.fill(); } void bb; },
    });
    hand(sc, rc, sol, s, skin, { bias: 0.4 });
  }
  // brooch pinning the cloak on the right shoulder
  const bro = fp(cf, 2, P.chestLen - 2, P.shW - 1);
  solid(sc, rc, balls([bro], [4.2], 3, 8), gold, { bias: 1.5, round: 3, after: (bb) => { const g = rc.g; g.strokeStyle = gold.outline; g.lineWidth = 1.1; g.beginPath(); g.arc(bb.c.x, bb.c.y, bb.r * 0.55, 0, 7); g.stroke(); } });
  // ------------------------------------------------ head
  addHead(sc, rc, { F: hF, R }, { ...face, eye: fr > 0.3 ? { ...face.eye, iris: '#c01820', iris2: '#ffb070', glow: true } : face.eye }, c.face, { bias: 1, shape: headShape });
  headBand(sc, rc, hF, R, 30, 0.28, tunic, 2.2);
  // frenzy: distorted flame-lit veins on the neck
  if (fr > 0.05) {
    const a = proj(j.neckBase, rc.view);
    sc.add(5, () => { rc.g.save(); rc.g.globalCompositeOperation = 'lighter'; glow(rc.g, a.x, a.y, 30 * rc.view.s, '#ff3a2a', 0.25 * fr); rc.g.restore(); });
  }
  // ------------------------------------------------ weapon
  if (c.weapon !== 'hidden') drawGaeBolg(c, fr + (c.fx.abilityId === 'gae-bolg-strike' ? Math.min(1, c.fx.p * 2) : 0));
}

export const sockets = (ev: Evaluated) => {
  const { sol } = ev, j = sol.j;
  const W = GAE_BOLG;
  const C = sol.frames.chest;
  return {
    weaponGrip: j.handR, weaponBase: weaponPt(sol, W, 0), weaponTip: weaponPt(sol, W, W.length), weaponBarbs: weaponPt(sol, W, W.length - 60), weaponMid: weaponPt(sol, W, W.length * 0.55),
    handL: j.handL, handR: j.handR, head: j.head, eyes: fp({ ...sol.frames.head, o: j.head }, P.headR * 0.9, P.headR * 0.12, 0), chest: j.chest, heart: fp(C, 5, P.chestLen * 0.55, -4),
    back: fp(C, -14, P.chestLen * 0.5, 0), aura: j.pelvis, brooch: fp(C, 2, P.chestLen - 2, P.shW - 1),
    footL: V(j.ankleL.x, 0, j.ankleL.z), footR: V(j.ankleR.x, 0, j.ankleR.z),
  };
};

export const character: CharacterModule = registerCharacter({
  id: 'cu-chulainn', name: 'Cú Chulainn', role: 'protector', version: 'v001', height: 206, tagline: 'The Hound of the Gate — a spear-dancer who never stops moving.',
  clips, abilities, expressions: ['neutral', 'angry', 'fearful', 'confident', 'surprised', 'exhausted', 'injured', 'frenzy'],
  weapon: GAE_BOLG, proportions, shadow: { rx: 42, rz: 28 }, defaultClip: 'idle',
  faceCustom: { frenzy: { eyes: 1.25, brow: -1, raise: -0.5, mouth: 0.95, smile: -0.9, pupil: 0.15, aux: 1 } },
  solve, build, sockets,
  portrait: { view: 52, frame: { cx: 4, cy: 183, h: 96 }, clip: 'ready', t: 0.18, expression: 'confident', weapon: true },
  palette: ['#9c2338', '#e0b03e', '#173a3c', '#d9a07e', '#2b1a20', '#2a4fa6'],
});
void [frameOf, ringAt, mix, ribbon, darken, lighten];
