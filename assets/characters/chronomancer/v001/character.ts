// CHRONOMANCER — v001 (proposed design, NOT approved). Gaunt, patient time-mage: layered indigo/burgundy robes with
// brass clockwork trim, a pocket-watch chain, silver hair under a half-circlet, a clock-iris eye and a brass monocle.
// Armillary rings float around him; their speed/direction follow the time spell being cast.
import { DEFAULT_PROP, HPose, Proportions, solveHumanoid, BONES } from '../../../../engine/studio/humanoid';
import { BuildCtx, CharacterModule, Evaluated, registerCharacter } from '../../../../engine/studio/character';
import { V, V3, add, fp, mul, norm, sub, proj, rot, Frame } from '../../../../engine/studio/math3';
import { M, Ring, bandCurve, glow, loft, loftCurve, rgba, solid, strokeCurve, ribbon, ringAt, mix } from '../../../../engine/studio/paint';
import { addHead, DEFAULT_HEAD, FaceDesign, HeadShape } from '../../../../engine/studio/face';
import { arm, boot, capsule, hand, leg, limb, plate, spineRing, torsoRings, trailChain } from '../../../../engine/studio/body';
import { braid, hairMass, headBand, sheet } from '../../../../engine/studio/hair';
import { weaponPt } from '../../../../engine/studio/weaponkit';
import { additive } from '../../../../engine/studio/fxlib';
import { gear } from '../../../../engine/studio/timewarp';
import { HOURWARDEN, drawHourwarden } from './weapon';
import { clips } from './clips';
import { abilities } from './abilities';

export const proportions: Proportions = { ...DEFAULT_PROP, legU: 54, legL: 56, footL: 25, hipW: 8, waist: 20, chestLen: 36, shW: 17, neckL: 10, headR: 12.4, armU: 33, armL: 31, handR: 5.2 };
const P = proportions;
const navy = M('#232c64', { light: '#5a6ec0', shadow: '#0c1034', outline: '#060820' });
const coat = M('#7c2744', { light: '#d0607a', shadow: '#34102a', outline: '#1a0614' });
const brass = M('#c89a46', { light: '#fff0b0', shadow: '#6a4418', outline: '#2a1a08' });
const skin = M('#e8cfba', { shadow: '#a0788a', light: '#fff0e0', outline: '#4a2a3a' });
const silver = M('#d9dfee', { shadow: '#7482aa', light: '#ffffff', outline: '#2a3050' });
const headShape: HeadShape = { ...DEFAULT_HEAD, chin: 0.52, chinDrop: 1.14, jawW: 0.54, cheek: 0.62, nose: 0.24, fwd: 0.92 };
const MODE: Record<string, { speed: number; col: string; core: string }> = { freeze: { speed: 0.04, col: '#bfefff', core: '#ffffff' }, rewind: { speed: -3.2, col: '#7fe8ff', core: '#d8fbff' }, accelerate: { speed: 6, col: '#ffb040', core: '#fff0c0' } };

const face: FaceDesign = {
  skin, mouthLat: -37, lip: '#a8606c', blush: '#d09098',
  eye: { iris: '#d8a238', iris2: '#fff0b0', sclera: '#f6f0e6', lash: '#2a1a30', w: 0.95, h: 0.95, slant: 0.08, lon: 25, lat: 3, ringed: true },
  brow: { color: '#aab4d0', w: 1, thick: 0.8, lat: 0.3 },
  extra: (c) => {
    const t = c.rc.time;
    for (const sd of [-1, 1]) c.at(sd * 25, 3, (g) => { // clock-face iris: ticks + two hands
      g.strokeStyle = 'rgba(40,20,10,0.75)'; g.lineWidth = 0.014; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * 0.12, Math.sin(a) * 0.12); g.lineTo(Math.cos(a) * 0.155, Math.sin(a) * 0.155); g.stroke(); }
      g.lineWidth = 0.02; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t * 0.6 + sd) * 0.1, Math.sin(t * 0.6 + sd) * 0.1); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t * 0.05) * 0.07, Math.sin(t * 0.05) * 0.07); g.stroke();
    });
    c.at(25, 3, (g) => { // brass monocle on the right eye
      g.strokeStyle = brass.outline; g.lineWidth = 0.085; g.beginPath(); g.arc(0, 0, 0.36, 0, 7); g.stroke(); g.strokeStyle = brass.base; g.lineWidth = 0.055; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.03; g.beginPath(); g.arc(0, 0, 0.3, 3.5, 4.4); g.stroke(); g.fillStyle = 'rgba(160,220,255,0.12)'; g.beginPath(); g.arc(0, 0, 0.34, 0, 7); g.fill();
      g.strokeStyle = brass.base; g.lineWidth = 0.025; g.beginPath(); g.moveTo(0.1, -0.36); g.quadraticCurveTo(0.5, -0.9, 0.35, -1.5); g.stroke();
    });
    c.at(-40, -16, (g) => { g.strokeStyle = 'rgba(120,70,90,0.5)'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(-0.1, 0.3); g.quadraticCurveTo(0, 0, -0.05, -0.3); g.stroke(); });
  },
};

export const solve = (pose: HPose, ctx: { weapon: string }): Evaluated => ({ pose, sol: solveHumanoid(P, pose, { grip: 0, span: 0 }), time: 0 });

function ringStroke(c: BuildCtx, pts: { x: number; y: number }[], col: string, w: number, ticks: boolean) {
  const g = c.rc.g;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [lw, cc, al] of [[w + 3, brass.outline, 1], [w, col, 1], [w * 0.3, '#ffffff', 0.7]] as [number, string, number][]) { g.globalAlpha = al; g.strokeStyle = cc; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); }
  g.globalAlpha = 1;
  if (ticks) { g.strokeStyle = brass.outline; g.lineWidth = 1.4; pts.forEach((p, i) => { if (i % 3 === 0 && i < pts.length - 1) { const q = pts[i + 1], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1; g.beginPath(); g.moveTo(p.x - (dy / l) * w * 0.7, p.y + (dx / l) * w * 0.7); g.lineTo(p.x + (dy / l) * w * 0.7, p.y - (dx / l) * w * 0.7); g.stroke(); } }); }
  g.restore();
}
function armRing(c: BuildCtx, center: V3, r: number, roll: number, pitch: number, spin: number, col: string, wid: number, dBias = 9) {
  const N = 64, cd = proj(center, c.rc.view).d;
  const pts = Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * 6.283; const p = add(center, rot(rot(V(Math.cos(a) * r, 0, Math.sin(a) * r), { yaw: spin }), { roll, pitch })); return proj(p, c.rc.view); });
  for (const front of [false, true]) {
    let cur: { x: number; y: number }[] = [];
    const flush = () => { if (cur.length > 1) { const seg = cur; c.sc.add(cd + (front ? dBias : -dBias), () => ringStroke(c, seg, col, wid, true)); } cur = []; };
    for (const p of pts) { if ((p.d >= cd) === front) cur.push(p); else flush(); }
    flush();
  }
}

export function build(c: BuildCtx) {
  const { sc, rc, sol } = c;
  const j = sol.j, cf = sol.frames.chest, fP = sol.frames.pelvis;
  const R = P.headR, T = c.time;
  const mode = MODE[c.clip.id] ?? { speed: 1, col: '#d8a850', core: '#ffe9a8' };
  const aStaff = mode.core;
  // ---- big clock halo behind the shoulders
  const hc = fp(cf, -16, P.chestLen * 0.62, 0);
  const hp0 = proj(hc, rc.view), ux = proj(add(hc, mul(cf.z, 56)), rc.view), uy = proj(add(hc, mul(cf.y, 56)), rc.view);
  const faceOn = Math.abs(Math.sin(rc.view.yaw * Math.PI / 180));
  sc.add(hp0.d - 10, () => {
    const g = rc.g; g.save(); g.transform((ux.x - hp0.x) / 56, (ux.y - hp0.y) / 56, (uy.x - hp0.x) / 56, (uy.y - hp0.y) / 56, hp0.x, hp0.y);
    g.globalAlpha = 0.9; g.strokeStyle = brass.outline; g.lineWidth = 3.2; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.stroke(); g.strokeStyle = brass.base; g.lineWidth = 1.8; g.stroke();
    g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 49, 0, 7); g.stroke();
    for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283 - 1.57, big = i % 5 === 0; g.lineWidth = big ? 2.2 : 0.8; g.beginPath(); g.moveTo(Math.cos(a) * (big ? 41 : 45), Math.sin(a) * (big ? 41 : 45)); g.lineTo(Math.cos(a) * 49, Math.sin(a) * 49); g.stroke(); }
    gear(g, 0, 0, 30, 18, T * 0.15 * mode.speed, mode.col, 0.7); gear(g, 33, 33, 13, 10, -T * 0.3 * mode.speed, brass.base, 0.7);
    g.strokeStyle = mode.col; g.lineWidth = 2; const a1 = T * 0.4 * mode.speed, a2 = T * 0.033 * mode.speed;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a1) * 38, Math.sin(a1) * 38); g.moveTo(0, 0); g.lineTo(Math.cos(a2) * 24, Math.sin(a2) * 24); g.stroke();
    g.restore(); additive(g, () => glow(g, hp0.x, hp0.y, 70 * rc.view.s * (0.4 + 0.6 * faceOn), mode.col, 0.12));
  });
  // ---- floating armillary rings
  const hubC = fp(cf, 2, P.chestLen * 0.35, 0);
  const sp = mode.speed * 38;
  armRing(c, hubC, 46, 0, 0, T * sp, brass.base, 3.2);
  armRing(c, hubC, 60, 34, 10, -T * sp * 0.7 + 40, mode.col, 2.6);
  armRing(c, hubC, 74, -42, -16, T * sp * 0.5 + 100, brass.base, 2.2);
  // ---- back coat panels + cloak
  const anc = (z: number, x = -8) => (ev: Evaluated) => fp(ev.sol.frames.chest, x, P.chestLen - 6, z);
  const kw = { lag: 0.06, sway: 0.5, fall: norm(V(-0.2, -1, 0)), drag: 1.1 };
  const cl = trailChain(c, anc(-(P.shW - 4)), 6, 19, { ...kw, phase: 0 }), cm = trailChain(c, anc(0, -10), 6, 21, { ...kw, phase: 0.9 }), cr = trailChain(c, anc(P.shW - 4), 6, 19, { ...kw, phase: 1.7 });
  sheet(sc, rc, cl, cm, coat, { bias: 3, folds: 3 });
  sheet(sc, rc, cm, cr, coat, { bias: 3, folds: 3 });
  // ---- legs / boots under the robe
  for (const s of ['L', 'R'] as const) {
    const [hip, knee, ankle] = leg(sol, s);
    limb(sc, rc, [hip, knee, ankle], [8.4, 6.2, 4.8], navy, { tex: 'hatch' });
    boot(sc, rc, sol, s, M('#3a2230', { light: '#8a5a6a', outline: '#120810' }), { shaft: 0.3, width: 5.6, toe: 1.15 });
    capsule(sc, rc, add(ankle, V(0, 7, 0)), add(ankle, V(0, 9, 0)), 6.4, 6.4, brass, { bias: 0.08, lw: 1 });
  }
  // ---- inner robe (long, flaring) + bodice
  const past = c.at(-0.08).sol.frames.pelvis, drift = mul(sub(past.o, fP.o), 0.8);
  const sk = (y: number, w: number, d: number, k: number): Ring => ({ c: add(fp(fP, -k * 4, y, 0), mul(drift, k)), ax: mul(fP.z, w), az: mul(fP.x, d) });
  const robe: Ring[] = [sk(-108, 29, 21, 1), sk(-80, 24, 17.5, 0.8), sk(-48, 20, 15, 0.5), sk(-18, 16.6, 12.6, 0.2), spineRing(sol, 0, 15, 10.8), spineRing(sol, 0.25, 13.6, 9.6)];
  loft(sc, rc, robe, navy, {
    bias: 6, tex: 'hatch',
    decals: () => {
      const h1 = loftCurve(rc, robe, [[0.0, -180], [0.0, 180]], 1.0, 40), h2 = loftCurve(rc, robe, [[0.05, -180], [0.05, 180]], 1.0, 40);
      bandCurve(rc, h1, h2, brass);
      for (let i = 0; i < 40; i += 4) { const a = h1[i], b = h2[i]; if (a.vis && b.vis) { rc.g.fillStyle = brass.shadow; rc.g.beginPath(); rc.g.arc((a.p.x + b.p.x) / 2, (a.p.y + b.p.y) / 2, 1.5, 0, 7); rc.g.fill(); } }
      strokeCurve(rc, loftCurve(rc, robe, [[0.8, 0], [0.12, 0]], 1.01, 10), brass.base, 1.6, 0.9);
    },
  });
  const tr = torsoRings(sol, [[0.18, 14.4, 10], [0.45, 15.8, 10.8], [0.72, 17.6, 11.6], [0.9, 17.4, 10.4], [1, 8.5, 7.2]]);
  loft(sc, rc, tr, coat, {
    bias: 6.5, tex: 'hatch',
    decals: () => {
      strokeCurve(rc, loftCurve(rc, tr, [[0.96, 0], [0.04, 0]], 1.02, 10), brass.base, 2.2, 1);
      loftCurve(rc, tr, [[0.9, 0], [0.12, 0]], 1.03, 5).forEach((q, i) => { if (q.vis && i % 4 === 1) { rc.g.fillStyle = brass.light; rc.g.strokeStyle = brass.outline; rc.g.lineWidth = 1; rc.g.beginPath(); rc.g.arc(q.p.x, q.p.y, 1.8 * rc.view.s * 0.8 + 0.8, 0, 7); rc.g.fill(); rc.g.stroke(); } });
      const wc = loftCurve(rc, tr, [[0.85, 70], [0.55, 40], [0.45, 18]], 1.03, 8); strokeCurve(rc, wc, brass.base, 1.2, 0.95);
      const q = wc[wc.length - 1]; if (q.vis) { rc.g.fillStyle = brass.base; rc.g.strokeStyle = brass.outline; rc.g.beginPath(); rc.g.arc(q.p.x, q.p.y, 3.6 * rc.view.s * 0.8 + 1, 0, 7); rc.g.fill(); rc.g.stroke(); rc.g.fillStyle = '#fff4d0'; rc.g.beginPath(); rc.g.arc(q.p.x, q.p.y, 2.4 * rc.view.s * 0.8, 0, 7); rc.g.fill(); }
      const b1 = loftCurve(rc, tr, [[0.14, -180], [0.14, 180]], 1.03, 32), b2 = loftCurve(rc, tr, [[0.24, -180], [0.24, 180]], 1.03, 32); bandCurve(rc, b1, b2, brass);
    },
  });
  // front tabards hanging from the belt
  for (const sd of [-1, 1]) {
    const mk = (z: number, k: number) => trailChain(c, (ev: Evaluated) => fp(ev.sol.frames.pelvis, 10, 12, z), 5, 17, { lag: 0.05, sway: 0.4, phase: k + sd, fall: norm(V(0.1, -1, 0)), drag: 1 });
    sheet(sc, rc, mk(sd * 3, 0), mk(sd * 12, 0.5), coat, { bias: 7, folds: 1 });
  }
  // ---- collar, neck, arms with bell sleeves
  const col = [fp(cf, 0, P.chestLen - 4, 9), fp(cf, 0, P.chestLen - 4, -9), fp(cf, 6, P.chestLen - 4, 0), fp(cf, -7, P.chestLen - 4, 0), fp(cf, 3, P.chestLen + 9, 7), fp(cf, 3, P.chestLen + 9, -7), fp(cf, -6, P.chestLen + 10, 0), fp(cf, 7, P.chestLen + 6, 0)];
  capsule(sc, rc, j.neckBase, j.neck, 4.6, 4.2, skin, { bias: 0.3 });
  solid(sc, rc, col, coat, { bias: 7, round: 3, after: (bb) => { const g = rc.g; g.strokeStyle = brass.base; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bb.x0 + 2, bb.y0 + bb.r * 0.4); g.lineTo(bb.x1 - 2, bb.y0 + bb.r * 0.4); g.stroke(); } });
  for (const s of ['L', 'R'] as const) {
    const [sh, el, wr] = arm(sol, s);
    limb(sc, rc, [sh, el, wr], [7, 7.6, 10.4], coat, { tex: 'hatch', bias: 2 });
    capsule(sc, rc, add(wr, mul(norm(sub(wr, el)), -2)), add(wr, mul(norm(sub(wr, el)), 3)), 8.4, 7.8, brass, { bias: 2.3, round: 2.5 });
    hand(sc, rc, sol, s, skin, { bias: 2.6 });
  }
  // ---- head: silver hair, circlet, face
  const hF: Frame = { ...sol.frames.head, o: j.head };
  hairMass(sc, rc, hF, R, silver, { k: 1.12, bias: 3.5, drop: 1 });
  [-1, 0, 1].forEach((k) => {
    const pts = trailChain(c, (ev: Evaluated) => fp({ ...ev.sol.frames.head, o: ev.sol.j.head }, -0.6 * R, -0.25 * R, k * 0.5 * R), 7, 13, { lag: 0.05, sway: 0.5, phase: k * 1.3, fall: norm(V(-0.35, -1, k * 0.2)) });
    ribbon(sc, rc, pts, [5 - Math.abs(k), 5, 4.6, 4, 3, 2, 1.1, 0.4], silver, { bias: 3.6, tex: 'hatch' });
  });
  addHead(sc, rc, { F: hF, R }, face, c.face, { bias: 1, shape: headShape });
  headBand(sc, rc, hF, R, 40, 0.1, brass, 2.4, 1.08);
  const gem = proj(fp(hF, R * 0.72, R * 0.78, 0), rc.view);
  sc.add(proj(hF.o, rc.view).d + 3, () => { const g = rc.g; additive(g, () => glow(g, gem.x, gem.y, 9 * rc.view.s, aStaff, 0.7)); });
  // ---- staff
  if (c.weapon !== 'hidden') drawHourwarden(c, c.clip.id === 'freeze' || c.clip.id === 'rewind' || c.clip.id === 'accelerate' ? 0.6 : 0, 5, mode.core === '#ffe9a8' ? '#ffc864' : mode.col);
  void ringAt; void plate; void braid; void mix; void rgba;
}
export const sockets = (ev: Evaluated) => {
  const { sol } = ev, j = sol.j, W = HOURWARDEN, C = sol.frames.chest;
  return {
    weaponGrip: j.handR, weaponBase: weaponPt(sol, W, 0), weaponTip: weaponPt(sol, W, W.length + 14), weaponMid: weaponPt(sol, W, 120),
    handL: j.handL, handR: j.handR, head: j.head, eyes: fp({ ...sol.frames.head, o: j.head }, P.headR * 0.9, P.headR * 0.1, 0), chest: j.chest,
    heart: fp(C, 7, P.chestLen * 0.55, 0), back: fp(C, -16, P.chestLen * 0.6, 0), ringHub: fp(C, 2, P.chestLen * 0.35, 0), aura: j.pelvis, footL: V(j.ankleL.x, 0, j.ankleL.z), footR: V(j.ankleR.x, 0, j.ankleR.z),
  };
};
export const character: CharacterModule = registerCharacter({
  id: 'chronomancer', name: 'Chronomancer', role: 'protector', version: 'v001', height: 232, tagline: 'He has already seen how this ends — and is patiently editing it.',
  clips, abilities, expressions: ['neutral', 'angry', 'fearful', 'confident', 'surprised', 'exhausted', 'injured', 'foresight'],
  weapon: HOURWARDEN, proportions, shadow: { rx: 36, rz: 28 }, defaultClip: 'idle',
  faceCustom: { foresight: { eyes: 1.2, brow: 0.2, raise: 0.45, mouth: 0.04, smile: 0.25, pupil: 0.4, gy: -0.1 } },
  solve: solve as any, build, sockets,
  portrait: { view: 54, frame: { cx: 2, cy: 182, h: 92 }, clip: 'ready', t: 0.3, expression: 'foresight', weapon: true },
  palette: ['#232c64', '#7c2744', '#c89a46', '#e8cfba', '#d9dfee', '#ffc864'],
});
void BONES;
