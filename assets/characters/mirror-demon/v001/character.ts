// MIRROR DEMON — v001 (proposed design, NOT approved). A lanky hunter assembled from fractured mirror-glass: floating
// torso shards separated by cold light, an asymmetric left arm that ends in a fan of blades, a cracked mask-like face
// with mismatched eyes, and shards that orbit and trail it like a shattered cloak.
import { DEFAULT_PROP, HPose, Proportions, solveHumanoid, BONES } from '../../../../engine/studio/humanoid';
import { BuildCtx, CharacterModule, Evaluated, registerCharacter } from '../../../../engine/studio/character';
import { V, V3, add, fp, mul, norm, sub, proj, cross, mix3 } from '../../../../engine/studio/math3';
import { M, glow, rgba, mix, ribbon } from '../../../../engine/studio/paint';
import { addHead, DEFAULT_HEAD, FaceDesign, HeadShape } from '../../../../engine/studio/face';
import { arm, balls, leg, trailChain } from '../../../../engine/studio/body';
import { crystal, MIRROR, shardBetween } from '../../../../engine/studio/crystal';
import { weaponPt } from '../../../../engine/studio/weaponkit';
import { additive } from '../../../../engine/studio/fxlib';
import { MIRRORBRAND, drawMirrorbrand } from './weapon';
import { clips } from './clips';
import { abilities } from './abilities';

export const proportions: Proportions = { ...DEFAULT_PROP, legU: 57, legL: 60, footL: 25, hipW: 8, waist: 22, chestLen: 39, shW: 20, shDrop: 4, neckL: 12, headR: 12.5, armU: 37, armL: 37, handR: 5 };
const P = proportions;
const dark = M('#5a5f9c', { light: '#cfe0ff', shadow: '#161a46', outline: '#080a24', rim: '#7ff3ff' });
const violet = M('#8a6fd0', { light: '#e6d8ff', shadow: '#2a1a60', outline: '#0e0830' });
const headShape: HeadShape = { ...DEFAULT_HEAD, chin: 0.78, chinDrop: 1.3, jawW: 0.5, cheek: 0.5, nose: 0.34, fwd: 0.95, up: 1.14 };
const CORE = '#9ff4ff';

const face: FaceDesign = {
  skin: M('#aebde0', { light: '#f6fbff', shadow: '#33397a', outline: '#0a0d30', rim: '#7ff3ff' }), lip: '#6a79c0', hidden: true,
  eye: { iris: '#bff', iris2: '#fff', sclera: '#fff', lash: '#0a0d30', w: 1, h: 1, slant: 0, lon: 25, lat: 3 },
  brow: { color: '#0a0d30', w: 1, thick: 1, lat: 0.3 },
  extra: (c) => {
    const f = c.f;
    // fractured mismatched eyes: left = tall slit, right = large cracked orb
    c.at(-24, 9, (g) => { const o = Math.max(0.05, f.eyes); g.fillStyle = '#eaffff'; g.beginPath(); g.moveTo(-0.05, 0.34 * o); g.lineTo(0.14, 0.02); g.lineTo(-0.04, -0.3 * o); g.lineTo(-0.16, 0.0); g.closePath(); g.fill(); g.strokeStyle = '#07102c'; g.lineWidth = 0.05; g.stroke(); g.fillStyle = '#0b1a3a'; g.fillRect(-0.03, -0.08, 0.04, 0.2 * o); });
    c.at(27, 0, (g) => { const o = Math.max(0.1, Math.min(1.3, f.eyes)); g.save(); g.beginPath(); g.ellipse(0, 0, 0.3, 0.27 * o, 0.15, 0, 7); g.clip(); const gr = g.createRadialGradient(0, 0, 0.02, 0, 0, 0.3); gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, '#aef4ff'); gr.addColorStop(1, '#3a60d0'); g.fillStyle = gr; g.fillRect(-0.4, -0.4, 0.8, 0.8); g.fillStyle = '#07102c'; g.beginPath(); g.ellipse(f.gx * 0.06, f.gy * 0.04, 0.045, 0.19 * o, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(8,16,60,0.8)'; g.lineWidth = 0.03; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0.02, 0.02); g.lineTo(Math.cos(i * 1.7 + 0.6) * 0.4, Math.sin(i * 1.7 + 0.6) * 0.4); g.stroke(); } g.restore(); g.strokeStyle = '#07102c'; g.lineWidth = 0.05; g.beginPath(); g.ellipse(0, 0, 0.3, 0.27 * o, 0.15, 0, 7); g.stroke(); });
    // brow slashes (angle follows expression)
    for (const sd of [-1, 1]) c.at(sd * 26, 24, (g) => { g.fillStyle = '#0a0d30'; g.beginPath(); const a = f.brow * 0.12 * sd; g.moveTo(-0.3 * sd, 0.04 - a); g.lineTo(0.34 * sd, 0.1 + a + 0.04); g.lineTo(0.3 * sd, 0.05 + a); g.lineTo(-0.28 * sd, -0.02 - a); g.closePath(); g.fill(); });
    // jagged mouth that gapes with `mouth`, smile = tooth amplitude
    c.at(2, -36, (g) => {
      const n = 11, w = 0.5, gap = f.mouth * 0.22 + 0.02, amp = 0.05 + Math.abs(f.smile) * 0.07;
      g.fillStyle = '#050a20'; g.beginPath();
      for (let i = 0; i <= n; i++) { const x = -w + (2 * w * i) / n; g.lineTo(x, 0.02 + (i % 2 ? amp : -amp) + f.smile * 0.06 * (1 - Math.abs(x) / w * 0)); }
      for (let i = n; i >= 0; i--) { const x = -w + (2 * w * i) / n; g.lineTo(x, -gap - (i % 2 ? -amp : amp) + f.smile * 0.06); }
      g.closePath(); g.fill();
      g.fillStyle = '#f2fbff'; for (let i = 1; i < n; i += 2) { const x = -w + (2 * w * i) / n; g.beginPath(); g.moveTo(x - 0.05, 0.02 + f.smile * 0.06); g.lineTo(x, 0.02 - amp - gap * 0.55 + f.smile * 0.06); g.lineTo(x + 0.05, 0.02 + f.smile * 0.06); g.fill(); }
    });
    // fracture lines, one half slightly offset
    c.at(-6, 12, (g) => { g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 0.025; g.beginPath(); g.moveTo(-0.2, 0.62); g.lineTo(0.06, 0.2); g.lineTo(-0.04, -0.2); g.lineTo(0.14, -0.7); g.stroke(); g.strokeStyle = 'rgba(8,16,60,0.7)'; g.lineWidth = 0.02; g.stroke(); });
    c.at(40, -10, (g) => { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.025; g.beginPath(); g.moveTo(-0.2, 0.3); g.lineTo(0.1, 0); g.lineTo(0.0, -0.4); g.stroke(); });
  },
};

export const solve = (pose: HPose, ctx: { weapon: string }): Evaluated => ({ pose, sol: solveHumanoid(P, pose, { grip: 0, span: 0 }), time: 0 });

export function build(c: BuildCtx) {
  const { sc, rc, sol } = c;
  const j = sol.j, cf = sol.frames.chest, fP = sol.frames.pelvis;
  const T = c.time;
  const dmg = c.damage;
  // ---- orbiting shards / shattered cloak (behind & around)
  for (let i = 0; i < 7; i++) {
    const a = T * (0.9 + (i % 3) * 0.25) + i * 0.9;
    const base = fp(cf, -14 - 8 * Math.cos(a), P.chestLen * (0.15 + 0.12 * i) + 6 * Math.sin(a * 1.3), (i - 3) * 8 + 10 * Math.sin(a));
    const past = c.at(-0.06 * (i % 3 + 1)).sol.frames.chest, lag = sub(fp(past, -14, P.chestLen * 0.5, 0), fp(cf, -14, P.chestLen * 0.5, 0));
    const b0 = add(base, mul(lag, 0.9));
    crystal(sc, rc, shardBetween(b0, add(b0, V(-18 - i * 3 - Math.abs(c.pose.vel) * 0.03, -26 - (i % 3) * 8, (i - 3) * 2)), 3.2 + (i % 2), 40 + i, 0.5), 50 + i, { bias: -2, mat: violet });
  }
  // ---- legs: three crystal segments each, long and slightly digitigrade-looking
  for (const s of ['L', 'R'] as const) {
    const [hip, knee, ankle] = leg(sol, s);
    const sd = s === 'L' ? 1 : 2;
    crystal(sc, rc, shardBetween(hip, knee, 8.6, 10 + sd, 0.45), 10 + sd, { mat: dark });
    crystal(sc, rc, shardBetween(add(knee, V(0, 1.5, 0)), ankle, 6.4, 14 + sd, 0.35), 20 + sd, { mat: dark });
    const toe = sol.j['toe' + s], heel = sol.j['heel' + s];
    crystal(sc, rc, [add(ankle, V(0, 3, 0)), toe, add(heel, V(0, 0, 3)), add(heel, V(0, 0, -3)), add(ankle, V(0, -5, 0))], 30 + sd, { mat: violet, bias: 0.05 });
    if (s === 'R') crystal(sc, rc, [add(knee, V(4, 3, 3)), add(knee, V(18, 8, 0)), add(knee, V(4, -4, -3))], 70, { bias: 0.1, lw: 1 });
  }
  // ---- torso: three floating shards with a glowing seam between them
  const ch = cf.o;
  const chestPts = [fp(cf, 0, P.chestLen + 3, P.shW + 4), fp(cf, 0, P.chestLen + 3, -P.shW - 3), fp(cf, 8, P.chestLen * 0.55, 15), fp(cf, 8, P.chestLen * 0.55, -15), fp(cf, -9, P.chestLen * 0.55, 14), fp(cf, -9, P.chestLen * 0.55, -14), fp(cf, 3, 4, 8), fp(cf, 3, 4, -8), fp(cf, -5, 4, 0), fp(cf, 11, P.chestLen * 0.8, 0), fp(cf, 0, P.chestLen + 10, 0)];
  crystal(sc, rc, chestPts, 5, { mat: dark, bias: 0.5, glints: 2 });
  crystal(sc, rc, [fp(cf, 9, P.chestLen * 0.9, 10), fp(cf, 12, P.chestLen * 0.62, 0), fp(cf, 9, P.chestLen * 0.9, -10), fp(cf, 6, P.chestLen * 0.4, 0)], 6, { mat: violet, bias: 0.6, glints: 1 });
  const wc = sol.j.waist;
  crystal(sc, rc, [fp(fP, 5, P.waist + 2, 9), fp(fP, 5, P.waist + 2, -9), fp(fP, -6, P.waist + 2, 0), fp(fP, 4, 4, 8), fp(fP, 4, 4, -8), fp(fP, -5, 4, 0)], 7, { mat: dark, bias: 0.4 });
  crystal(sc, rc, [fp(fP, 0, 0, 11), fp(fP, 0, 0, -11), fp(fP, 8, -3, 0), fp(fP, -9, -3, 0), fp(fP, 0, -14, 0), fp(fP, 6, -9, 7), fp(fP, 6, -9, -7)], 8, { mat: dark, bias: 0.3 });
  const gl = proj(add(wc, V(0, 3, 0)), rc.view), gl2 = proj(add(ch, V(0, -P.chestLen * 0.5 + 1, 0)), rc.view);
  sc.add(proj(ch, rc.view).d + 0.7, () => { const g = rc.g; additive(g, () => { glow(g, gl.x, gl.y, 15 * rc.view.s, CORE, 0.55); glow(g, gl2.x, gl2.y, 13 * rc.view.s, CORE, 0.4); }); });
  if (dmg > 0.4) { const q = proj(fp(cf, 12, P.chestLen * 0.6, 4), rc.view); sc.add(proj(ch, rc.view).d + 0.9, () => { const g = rc.g; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(q.x - 12, q.y - 14); g.lineTo(q.x + 2, q.y); g.lineTo(q.x - 4, q.y + 9); g.lineTo(q.x + 10, q.y + 22); g.stroke(); }); }
  // ---- neck + head
  crystal(sc, rc, shardBetween(j.neckBase, add(j.neck, V(0, 2, 0)), 4.5, 3), 11, { mat: dark, bias: 0.55 });
  const hF = { ...sol.frames.head, o: j.head };
  const R = P.headR;
  const crown = [fp(hF, -4, R * 1.0, 0), fp(hF, -14, R * 2.0, 4), fp(hF, -2, R * 1.2, 7), fp(hF, -8, R * 1.9, -6), fp(hF, -2, R * 1.1, -7), fp(hF, -18, R * 1.5, 0)];
  addHead(sc, rc, { F: hF, R }, face, c.face, { bias: 1.2, shape: headShape, extraPts: crown, round: 1.5 });
  // ---- arms: right = normal crystal arm + brand; left = long arm ending in a blade fan
  const [shR, elR, wrR] = arm(sol, 'R'), [shL, elL, wrL] = arm(sol, 'L');
  crystal(sc, rc, shardBetween(shR, elR, 6.8, 21, 0.5), 41, { mat: dark, bias: 0.2 });
  crystal(sc, rc, shardBetween(elR, wrR, 5.2, 22, 0.4), 42, { mat: dark, bias: 0.22 });
  crystal(sc, rc, [wrR, add(sol.j.handR, V(0, 0, 0)), add(wrR, V(4, 3, 4)), add(wrR, V(4, -3, -4)), add(sol.j.handR, V(3, 0, 0))], 43, { mat: violet, bias: 0.3 });
  crystal(sc, rc, shardBetween(shL, elL, 7.2, 23, 0.5), 44, { mat: dark, bias: 0.2 });
  const dirL = norm(sub(wrL, elL));
  const ext = add(wrL, mul(dirL, 16));
  crystal(sc, rc, shardBetween(elL, ext, 5.6, 24, 0.4), 45, { mat: dark, bias: 0.22 });
  const wl = c.pose.wOut;
  [[-0.35, 62, 0.9], [0.0, 80, 1], [0.42, 50, 0.8]].forEach(([sp, len, w], i) => {
    const side = cross(dirL, V(0, 1, 0)), d2 = norm(add(dirL, add(mul(side, sp * 0.8), V(0, sp * 0.3 - 0.05, 0))));
    crystal(sc, rc, [ext, add(ext, mul(d2, len * 0.45 * (0.6 + 0.4 * wl))).valueOf() as V3, add(add(ext, mul(d2, len * (0.6 + 0.4 * wl))), V(0, 0, 0)), add(add(ext, mul(d2, len * 0.4)), mul(side, 4 * w)), add(add(ext, mul(d2, len * 0.4)), mul(side, -4 * w)), add(ext, V(0, 3, 0))], 60 + i, { mat: dark, bias: 0.3, glints: 1 });
  });
  if (c.weapon !== 'hidden') drawMirrorbrand(c, c.weapon === 'drawn' ? Math.max(0.15, c.pose.wOut) : 0.12);
  void balls; void trailChain; void ribbon; void mix; void rgba; void mix3;
}

export const sockets = (ev: Evaluated) => {
  const { sol } = ev, j = sol.j, W = MIRRORBRAND, C = sol.frames.chest;
  const dirL = norm(sub(j.wristL, j.elbL));
  return {
    weaponGrip: j.handR, weaponBase: weaponPt(sol, W, 0), weaponTip: weaponPt(sol, W, W.length * Math.max(0.15, sol.pose.wOut)), weaponMid: weaponPt(sol, W, 70),
    handL: j.handL, bladeFanTip: add(j.wristL, mul(dirL, 90)), handR: j.handR, head: j.head, eyes: fp({ ...sol.frames.head, o: j.head }, P.headR * 0.9, P.headR * 0.1, 0),
    chest: j.chest, heart: fp(C, 8, P.chestLen * 0.55, 0), back: fp(C, -12, P.chestLen * 0.5, 0), aura: j.pelvis, footL: V(j.ankleL.x, 0, j.ankleL.z), footR: V(j.ankleR.x, 0, j.ankleR.z),
  };
};
export const character: CharacterModule = registerCharacter({
  id: 'mirror-demon', name: 'Mirror Demon', role: 'hunter', version: 'v001', height: 212, tagline: 'What the glass shows is a promise, not a reflection.',
  clips, abilities, expressions: ['neutral', 'angry', 'fearful', 'confident', 'surprised', 'exhausted', 'injured', 'fractured-grin'],
  weapon: MIRRORBRAND, proportions, shadow: { rx: 40, rz: 26 }, defaultClip: 'idle',
  faceCustom: { 'fractured-grin': { eyes: 1.25, brow: -0.7, mouth: 0.9, smile: 1, gx: 0, pupil: 0.3 } },
  solve: solve as any, build, sockets,
  portrait: { view: 50, frame: { cx: 6, cy: 198, h: 108 }, clip: 'ready', t: 0.2, expression: 'fractured-grin', weapon: true },
  palette: ['#5a5f9c', '#cfe0ff', '#8a6fd0', '#9ff4ff', '#161a46', '#f6fbff'],
});
void MIRROR; void BONES;
