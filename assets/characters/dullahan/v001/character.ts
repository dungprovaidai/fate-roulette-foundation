// DULLAHAN — v001 (proposed design, NOT approved). Headless Celtic death-rider in ancient black iron with a torn
// grave-green cloak; carries his own ghost-lit head and the cursed glaive Hearse-Toll. Rides the spectral warhorse "Mournmare".
import { DEFAULT_PROP, HPose, Proportions, solveHumanoid } from '../../../../engine/studio/humanoid';
import { BuildCtx, CharacterModule, Evaluated, registerCharacter } from '../../../../engine/studio/character';
import { V, V3, add, fp, frameOf, mul, norm, sub, proj, Frame } from '../../../../engine/studio/math3';
import { M, Ring, bandCurve, glow, loft, loftCurve, rgba, solid, strokeCurve, ribbon, mix } from '../../../../engine/studio/paint';
import { addHead, DEFAULT_HEAD, FaceDesign, HeadShape } from '../../../../engine/studio/face';
import { arm, balls, boot, capsule, hand, leg, limb, plate, spineRing, torsoRings, trailChain } from '../../../../engine/studio/body';
import { braid, sheet } from '../../../../engine/studio/hair';
import { weaponPt } from '../../../../engine/studio/weaponkit';
import { solveQuadruped, QPose, QREST, QBONES } from '../../../../engine/studio/quadruped';
import { additive, flame } from '../../../../engine/studio/fxlib';
import { BONES } from '../../../../engine/studio/humanoid';
import { HEARSE_TOLL, drawGlaive } from './weapon';
import { drawHorse, iron, GHOST, GHOST2 } from './horse';
import { clips } from './clips';
import { abilities } from './abilities';

export const proportions: Proportions = { ...DEFAULT_PROP, legU: 52, legL: 54, footL: 28, hipW: 10, waist: 20, chestLen: 38, shW: 24, neckL: 9, headR: 13, armU: 34, armL: 32, handR: 6.4 };
const P = proportions;
const cloth = M('#1a2024', { light: '#43606a', shadow: '#080c10', outline: '#04070a' });
const cloak = M('#18302e', { light: '#3a7a68', shadow: '#08141a', outline: '#040a0e', rim: '#6dffc0' });
const bronze = M('#8a6a34', { light: '#e6c677', shadow: '#3a2812', outline: '#1a1008' });
const ash = M('#aeb8b0', { shadow: '#56687a', light: '#e8f2e4', outline: '#141c28' });
const wisp = M('#d4dede', { light: '#ffffff', shadow: '#7a8e9a', outline: '#1a2430' });

const headShape: HeadShape = { ...DEFAULT_HEAD, chin: 0.62, chinDrop: 1.2, jawW: 0.7, cheek: 0.56, nose: 0.1, side: 0.8 };
const face: FaceDesign = {
  skin: ash, mouthLat: -36, lip: '#46505a', teeth: '#eae6d2', fangs: true,
  eye: { iris: '#2bd49a', iris2: '#c8ffe8', sclera: '#0a1216', lash: '#0a1014', w: 1.1, h: 1.1, slant: 0.2, lon: 25, lat: 3, glow: true },
  brow: { color: '#e8eeea', w: 1.1, thick: 1.8, lat: 0.34 },
  extra: (c) => {
    c.at(0, -6, (g) => { g.strokeStyle = rgba('#2a3640', 0.9); g.lineWidth = 0.035; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0.5, 0.2 - i * 0.1); g.lineTo(0.72, 0.19 - i * 0.1); g.stroke(); } });
    c.at(-38, -14, (g) => { g.fillStyle = rgba('#1a2430', 0.45); g.beginPath(); g.ellipse(0, 0, 0.2, 0.34, 0.2, 0, 7); g.fill(); });
    c.at(38, -14, (g) => { g.fillStyle = rgba('#1a2430', 0.45); g.beginPath(); g.ellipse(0, 0, 0.2, 0.34, -0.2, 0, 7); g.fill(); });
  },
};

export const solve = (pose: HPose, ctx: { clip: any; t: number; weapon: string }): Evaluated => {
  const mounted = !!ctx.clip.mounted;
  if (!mounted) {
    const sol = solveHumanoid(P, pose, { grip: ctx.weapon === 'drawn' ? 1 : 0, span: HEARSE_TOLL.span });
    return { pose, sol, time: 0 };
  }
  const q: QPose = { ...QREST, ...(ctx.clip.horse?.(ctx.t) ?? {}) };
  const hs = solveQuadruped(q);
  const p2 = { ...pose, lean: pose.lean - 0.6 * (hs.ang[0].pitch ?? 0) };
  const sol = solveHumanoid(P, p2, { grip: ctx.weapon === 'drawn' ? 1 : 0, span: HEARSE_TOLL.span, mount: { saddle: fp(hs.body, 4, 33, 0), chain: hs.ang } });
  return { pose, sol, horse: hs, extra: { horse: hs, horseB: hs.B }, time: 0 };
};

export function build(c: BuildCtx) {
  const { sc, rc, sol } = c;
  const j = sol.j;
  const hs = c.ev.horse;
  const R = P.headR;
  const fxk = c.fx.abilityId ? Math.min(1, ((c.fx.params.glow as number) ?? 0.6)) : 0;
  if (hs) drawHorse(c, hs, fxk);
  const cf = sol.frames.chest;
  // ---------------- tattered cloak
  const anc = (z: number) => (ev: Evaluated) => fp(ev.sol.frames.chest, -9, P.chestLen - 5, z);
  const kw = { lag: 0.055, sway: 0.9, fall: norm(V(-0.4, -1, 0)), drag: 1.2 };
  const cl = trailChain(c, anc(-(P.shW - 3)), 7, 19, { ...kw, phase: 0 }), cm = trailChain(c, anc(0), 7, 21, { ...kw, phase: 0.8 }), cr = trailChain(c, anc(P.shW - 3), 7, 19, { ...kw, phase: 1.6 });
  const glowHem = (bb: any) => { const g = rc.g; additive(g, () => glow(g, bb.c.x, bb.y1 - 4, bb.r * 0.55, '#3dffb0', 0.14 + 0.2 * fxk)); };
  sheet(sc, rc, cl, cm, cloak, { bias: 3, folds: 2, ragged: 6, after: glowHem });
  sheet(sc, rc, cm, cr, cloak, { bias: 3, folds: 2, ragged: 7, after: glowHem });
  // ---------------- legs (riding legs hug the horse)
  for (const s of ['L', 'R'] as const) {
    const [hip, knee, ankle] = leg(sol, s);
    limb(sc, rc, [hip, knee, ankle], [11.4, 8, 5.8], cloth, { tex: 'hatch' });
    plate(sc, rc, hip, knee, 0.1, 0.86, 10.8, 8.8, iron, { round: 4, bias: 0.04 });
    capsule(sc, rc, add(knee, V(0, 0, 0)), add(knee, mul(norm(sub(ankle, knee)), 6)), 8.4, 7.6, iron, { bias: 0.08, round: 3 });
    solid(sc, rc, [add(knee, V(8, 0, s === 'L' ? -2 : 2)), add(knee, V(15, 3, 0)), add(knee, V(8, 5, 0)), add(knee, V(8, -3, 0))], iron, { sharp: true, bias: 0.1, lw: 1 });
    plate(sc, rc, knee, ankle, 0.12, 0.96, 7.4, 6.1, iron, { round: 3, bias: 0.05 });
    boot(sc, rc, sol, s, iron, { shaft: 0.1, width: 6.9, toe: 1.1 });
    if (hs) { // stirrup straps
      const a = hs.saddle, st = sol.j['ankle' + s];
      ribbon(sc, rc, [add(a, V(0, -4, s === 'L' ? -19 : 19)), st], [1.4, 1.4], M('#3a2a1a'), { bias: 0.05, lw: 0.9 });
    }
  }
  // ---------------- cuirass + tassets
  const tr = torsoRings(sol, [[0, 17, 12.5], [0.2, 15.4, 11.4], [0.5, 19.4, 13.6], [0.76, 22.6, 14.6], [0.91, 22.2, 12.6], [1, 10, 8]]);
  loft(sc, rc, tr, iron, {
    bias: 0.5, tex: 'hatch',
    decals: () => {
      strokeCurve(rc, loftCurve(rc, tr, [[0.96, 0], [0.12, 0]], 1.015, 10), '#0a0c12', 2.2, 0.9);
      for (const t of [0.34, 0.46, 0.58, 0.7]) strokeCurve(rc, loftCurve(rc, tr, [[t, -70], [t + 0.02, 0], [t, 70]], 1.015, 8), '#9aa8c4', 1.3, 0.55);
      const b1 = loftCurve(rc, tr, [[0.2, -180], [0.2, 180]], 1.02, 36), b2 = loftCurve(rc, tr, [[0.3, -180], [0.3, 180]], 1.02, 36);
      bandCurve2(rc, b1, b2);
      const q = loftCurve(rc, tr, [[0.64, 0], [0.64, 1]], 1.03, 1)[0];
      if (q.vis) { additive(rc.g, () => glow(rc.g, q.p.x, q.p.y, 13 * rc.view.s, GHOST, 0.5 + 0.3 * fxk)); rc.g.strokeStyle = rgba(GHOST2, 0.9); rc.g.lineWidth = 1.4; rc.g.beginPath(); rc.g.arc(q.p.x, q.p.y, 4.2 * rc.view.s * 0.8, 0, 7); rc.g.stroke(); }
    },
  });
  const fP = sol.frames.pelvis, pastP = c.at(-0.08).sol.frames.pelvis, drift = mul(sub(pastP.o, fP.o), 0.6);
  const ring = (y: number, w: number, d: number, k: number): Ring => ({ c: add(fp(fP, -k * 2, y, 0), mul(drift, k)), ax: mul(fP.z, w), az: mul(fP.x, d) });
  const sk: Ring[] = [ring(-34, 21, 15.5, 1), ring(-18, 20, 14.5, 0.6), ring(-4, 18.5, 13.2, 0.2), spineRing(sol, 0, 17.4, 12.6), spineRing(sol, 0.2, 15.6, 11.6)];
  loft(sc, rc, sk, iron, { bias: 5, tex: 'hatch', decals: () => { for (const t of [0.22, 0.45, 0.7]) strokeCurve(rc, loftCurve(rc, sk, [[t, -180], [t, 180]], 1.01, 36), '#a8b6d0', 1.2, 0.5); } });
  // ---------------- gorget + neck void
  capsule(sc, rc, j.neckBase, j.neck, 9.2, 8.2, iron, { bias: 0.6, round: 3 });
  const nf = sol.frames.head;
  const ringPts = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.283; return fp(nf, Math.cos(a) * 7.2, 1, Math.sin(a) * 7.2); });
  const pr = ringPts.map((p) => proj(p, rc.view));
  sc.add(proj(j.neck, rc.view).d + 0.9, () => {
    const g = rc.g, s = rc.view.s;
    g.save(); g.beginPath(); pr.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath();
    const mid = proj(fp(nf, 0, 1, 0), rc.view); const gr = g.createRadialGradient(mid.x, mid.y, 0, mid.x, mid.y, 9 * s);
    gr.addColorStop(0, '#9dffe2'); gr.addColorStop(0.35, '#15a58a'); gr.addColorStop(1, '#02080c'); g.fillStyle = gr; g.fill(); g.strokeStyle = iron.outline; g.lineWidth = 1.6; g.stroke(); g.restore();
    for (let k = 0; k < 4; k++) flame(g, mid.x + (k - 1.5) * 3.5 * s, mid.y, -Math.PI / 2 + (k - 1.5) * 0.16, (22 + k * 5 + 10 * fxk) * s, 4.5 * s, rc.time * 1.4, 70 + k, '#16b595', GHOST2, 0.9);
  });
  solid(sc, rc, ringPts.map((p) => add(p, V(0, 1.2, 0))).concat(ringPts.map((p) => add(mul(add(p, mul(nf.o, 0)), 1.0), V(0, -4, 0)))), iron, { bias: 0.55, round: 2.5, lw: 1.5 });
  // ---------------- arms, pauldrons, gauntlets
  for (const s of ['L', 'R'] as const) {
    const [sh, el, wr] = arm(sol, s);
    const sd = s === 'L' ? -1 : 1;
    limb(sc, rc, [sh, el, wr], [8.4, 6.9, 5.6], cloth, { tex: 'hatch' });
    plate(sc, rc, el, wr, 0.1, 0.96, 6.4, 5.7, iron, { round: 3, bias: 0.12 });
    capsule(sc, rc, el, add(el, mul(norm(sub(el, sh)), 3)), 6.6, 6.2, iron, { bias: 0.13, round: 2 });
    const up = fp(cf, 0, P.chestLen - 1, sd * (P.shW + 1));
    for (let i = 0; i < 3; i++) capsule(sc, rc, add(up, V(0, 2.5 - i * 3.2, sd * (1 + i * 0.8))), add(add(up, V(0, -5 - i * 3.6, sd * (6 + i * 1.5))), mul(sub(sh, up), 0)), 10.5 - i * 0.6, 9.4 - i * 0.7, iron, { bias: 0.7 + i * 0.01, round: 4 });
    solid(sc, rc, [add(up, V(0, 8, sd * 8)), add(up, V(-3, 5, sd * 4)), add(up, V(3, 5, sd * 4)), add(up, V(0, 22, sd * 9))], iron, { sharp: true, bias: 0.8, lw: 1.1 });
    hand(sc, rc, sol, s, iron, { size: 1.18, bias: 0.4 });
  }
  // ---------------- the carried head (held by the hair from the left hand)
  const past = c.at(-0.07).sol.j.handL;
  const sway = mul(sub(past, j.handL), 0.8);
  const hc = add(add(j.handL, V(2, -R * 1.05, 0)), sway);
  const hh: Frame = frameOf(hc, [{ pitch: c.pose.hp, yaw: c.pose.hy, roll: c.pose.hr + sway.x * 0.6 }]);
  const hp2 = { ...c.face, mouth: Math.max(c.face.mouth, 0.35), smile: Math.max(c.face.smile, 0.5) };
  addHead(sc, rc, { F: hh, R }, face, hp2, { bias: 0.9, shape: headShape });
  const hairAnchor = (z: number) => (ev: Evaluated) => add(ev.sol.j.handL, V(1, -R * 0.0, z));
  [-1, 0, 1].forEach((k) => {
    const ch = trailChain(c, (ev) => { const h0 = ev.sol.j.handL; return add(h0, V(1.5, -R * 1.05 + R * 0.95, k * 3)); }, 7, 8.2, { lag: 0.05, sway: 1.1, phase: k * 2, fall: norm(V(-0.2, -1, k * 0.35)), drag: 1.4 });
    ribbon(sc, rc, ch, [3.4, 3.3, 3, 2.6, 2, 1.4, 0.8, 0.3], wisp, { bias: 1.1, tex: 'hatch' });
  });
  void hairAnchor; void braid;
  // hair braided to the hand (the grip)
  // ---------------- weapon
  if (c.weapon !== 'hidden') drawGlaive(c, fxk);
  void mix; void torsoRings;
}
function bandCurve2(rc: any, a: any[], b: any[]) {
  const g = rc.g;
  for (let i = 0; i < a.length - 1; i++) if (a[i].vis && b[i].vis && a[i + 1].vis && b[i + 1].vis) {
    g.fillStyle = bronze.base; g.strokeStyle = bronze.outline; g.lineWidth = 0.8; g.beginPath(); g.moveTo(a[i].p.x, a[i].p.y); g.lineTo(a[i + 1].p.x, a[i + 1].p.y); g.lineTo(b[i + 1].p.x, b[i + 1].p.y); g.lineTo(b[i].p.x, b[i].p.y); g.closePath(); g.fill(); if (i % 3 === 0) g.stroke();
  }
}

export const sockets = (ev: Evaluated) => {
  const { sol } = ev, j = sol.j, W = HEARSE_TOLL, hs = ev.horse;
  const hc = add(j.handL, V(2, -P.headR * 1.05, 0));
  const base: Record<string, V3> = {
    weaponGrip: j.handR, weaponBase: weaponPt(sol, W, 0), weaponTip: weaponPt(sol, W, W.length), weaponBlade: weaponPt(sol, W, W.length - 34, 14, 0),
    handL: j.handL, handR: j.handR, head: hc, headEyes: add(hc, V(P.headR * 0.9, P.headR * 0.1, 0)), chest: j.chest, back: fp(sol.frames.chest, -14, P.chestLen * 0.5, 0),
    neckVoid: j.neck, aura: j.pelvis, footL: V(j.ankleL.x, 0, j.ankleL.z), footR: V(j.ankleR.x, 0, j.ankleR.z),
  };
  if (hs) Object.assign(base, { saddle: hs.saddle, horseEyes: hs.muzzle, horseMane: hs.neck[2], horseTail: hs.tailRoot, hoofLF: hs.legs.LF.hoof, hoofRF: hs.legs.RF.hoof, hoofLH: hs.legs.LH.hoof, hoofRH: hs.legs.RH.hoof, footL: V(hs.legs.LH.hoof.x, 0, hs.legs.LH.hoof.z), footR: V(hs.legs.RH.hoof.x, 0, hs.legs.RH.hoof.z) });
  return base;
};
const rigLines = (ev: Evaluated): [V3, V3][] => {
  const L = BONES.filter(([a, b]) => ev.sol.j[a] && ev.sol.j[b]).map(([a, b]) => [ev.sol.j[a], ev.sol.j[b]] as [V3, V3]);
  if (ev.horse) for (const [a, b] of QBONES) if (ev.horse.j[a] && ev.horse.j[b]) L.push([ev.horse.j[a], ev.horse.j[b]]);
  return L;
};

export const character: CharacterModule = registerCharacter({
  id: 'dullahan', name: 'Dullahan', role: 'hunter', version: 'v001', height: 262, tagline: 'The headless rider who calls your name — and the road itself answers.',
  clips, abilities, expressions: ['neutral', 'angry', 'fearful', 'confident', 'surprised', 'exhausted', 'injured', 'hollow-grin'],
  weapon: HEARSE_TOLL, proportions, shadow: { rx: 92, rz: 30 }, defaultClip: 'idle',
  faceCustom: { 'hollow-grin': { eyes: 1.1, brow: -0.4, raise: 0.1, mouth: 0.9, smile: 1, pupil: 0.3 } },
  solve: solve as any, build, sockets, rigLines,
  portrait: { view: 36, frame: { cx: 24, cy: 168, h: 176 }, clip: 'gaze', t: 1.7, expression: 'hollow-grin', weapon: true },
  palette: ['#2a2f3c', '#18302e', '#2bd49a', '#aeb8b0', '#141a33', '#8a6a34'],
});
