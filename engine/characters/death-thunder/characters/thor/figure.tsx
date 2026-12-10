// THOR — original weathered Norse thunder-god design: copper-red braided beard, riveted bronze-and-iron armour, wolf-fur mantle,
// storm-grey cloak, iron rune circlet and a heavy rune-bound war-hammer ("Stormward"). No winged helm, no red cape.
import React from 'react';
import { DEG, Key, Pose, TAU, V3, V2, add, addPose, clamp, cross, ease, euler, hash, keyed, lerp, madd, mul, n1, norm, proj, projVec, rotY, smooth, spline3, sub, v3 } from '../../runtime/core';
import { Glow, Layered, Part, makeCtx, mesh, meshLines, pathOf, ringsAlong, tube } from '../../runtime/draw';
import { HDims, HP0, HWeapon, bipedGait, gaitArms, solveHumanoid } from '../../runtime/humanoid';
import { mat } from '../../runtime/style';
import { Lightning, Particles, Shock, TargetProxy, Ribbon, RuneCircle, flash } from '../../runtime/vfx';
import type { AbilityDef, ClipDef, ContactFrame, RenderOutput, ResolvedProps, Socket } from '../../runtime/types';

export const TD: HDims = { thigh: 58, shin: 56, ankleH: 10, foot: 32, torso: 78, neck: 12, headR: 15, shoulderW: 37, hipW: 15, upper: 46, fore: 42, hand: 14 };
export const TW: HWeapon = { grip: 14, span: 24 };
const HANDLE = 66;

const T0: Pose = {
  ...HP0, ry: -6, lean: 3, chest: 2, hp: 3, lfz: 22, rfz: -22, lfx: 8, rfx: -10, lfp: 4, rfp: 4,
  rhx: 16, rhy: -70, rhz: -44, lhx: 4, lhy: -68, lhz: 44, lel: 0.9, rel: 0.9, wa: 172, wr: 0, wyaw: 0, wtw: 0, cape: 0.2, jaw: 0, ghost: 1,
};
const K = (t: number, p: Pose, e?: Key[2]): Key => [t, p, e];
function kclip(id: string, label: string, category: ClipDef['category'], duration: number, loop: boolean, keys: Key[], o: { contacts?: ContactFrame[]; amb?: number } = {}): ClipDef {
  const a = o.amb ?? 1;
  return { id, label, category, duration, loop, contacts: o.contacts, pose: (t) => { const p = keyed(t, keys, T0); const ph = (t / duration) * TAU; return addPose(p, { chest: Math.sin(ph) * 1.1 * a, ry: Math.sin(ph * 2) * 0.7 * a, hp: Math.sin(ph + 1) * 1.2 * a, cape: Math.sin(ph) * 0.15 * a }); } };
}
function gclip(id: string, label: string, T: number, o: { stride: number; lift: number; bob: number; width: number; duty: number; lean: number; arm: number; hx: number; wa: number; gv: number; twoH?: number }): ClipDef {
  return {
    id, label, category: 'locomotion', duration: T, loop: true,
    contacts: [{ frame: 0, kind: 'foot-plant', socket: 'footL' }, { frame: T / 2, kind: 'foot-plant', socket: 'footR' }],
    pose: (t) => {
      const ph = t / T;
      const g = bipedGait(ph, { stride: o.stride, lift: o.lift, bob: o.bob, width: o.width, duty: o.duty, lean: o.lean, sway: 2.2, swing: 1.1 });
      return { ...T0, ...gaitArms(ph, o.arm, { x: o.hx, y: -68, z: 42 }), ...g, rhz: -42, wa: o.wa, wtw: 0, gv: o.gv, cape: 0.8 + o.gv * 0.1, hp: 2, ry: g.ry - 4, twoH: o.twoH ?? 0, rhx: o.hx + 6 + Math.cos(ph * TAU) * 6 };
    },
  };
}
const RDY: Pose = { twoH: 1, wa: 118, wyaw: 0, lean: 9, chest: 4, hp: 6, rhx: 30, rhy: -48, rhz: -30, lfz: 24, rfz: -24, lfx: 22, rfx: -22, ry: -14 };

export const THOR_CLIPS: Record<string, ClipDef> = Object.fromEntries([
  kclip('idle', 'Idle — planted, hammer low', 'idle', 110, true, [K(0, {}), K(55, { hy: 12, hp: 5, lean: 4, rz: 1.5 }), K(110, {})]),
  kclip('breathe', 'Ambient — heavy breath', 'idle', 140, true, [K(0, {}), K(70, { chest: -4, ry: -3, lean: 1, hp: -2, lhy: -62, rhy: -64, cape: 0.5 }), K(140, {})], { amb: 1.6 }),
  gclip('walk', 'Walk — heavy stride', 44, { stride: 54, lift: 10, bob: 3, width: 21, duty: 0.62, lean: 5, arm: 9, hx: 10, wa: 168, gv: 54 / (0.62 * 44) }),
  gclip('run', 'Run — thundering charge', 26, { stride: 100, lift: 22, bob: 7, width: 17, duty: 0.4, lean: 20, arm: 24, hx: 8, wa: 130, gv: 100 / (0.4 * 26) }),
  kclip('turn', 'Turn — pivot on planted foot', 'locomotion', 46, false, [K(0, {}), K(10, { hy: -30, twist: -10, lean: 5 }), K(30, { yaw: 140, hy: -10, lfx: 0, rfx: -26, ry: -10, cape: 1.3 }, 'inOutCubic'), K(46, { yaw: 180, hy: 0, ry: -6 }, 'outCubic')]),
  kclip('alert', 'Alert — chest out, scanning', 'idle', 66, false, [K(0, {}), K(10, { lean: -3, chest: -5, hp: -4, ry: -2, twoH: 0.7, wa: 140, rhy: -58, lhx: 20, lhy: -52, lhz: 34, hy: 20 }, 'outBack'), K(40, { hy: -22 }), K(66, { hy: 0 })]),
  kclip('ready', 'Ready stance — two-hand guard', 'idle', 90, true, [K(0, { ...RDY }), K(45, { ...RDY, lean: 11, ry: -16, chest: 5, hp: 8 }), K(90, { ...RDY })]),
  kclip('attack_swing', 'Basic attack — horizontal hammer sweep', 'attack', 42, false, [
    K(0, { ...RDY }), K(11, { ...RDY, wa: 92, wyaw: -68, twist: -40, lean: 6, rhx: 14, rhy: -52, rhz: -46, ry: -16, lfx: 18, hy: 12 }, 'outCubic'),
    K(17, { wa: 92, wyaw: 40, twist: 48, lean: 22, rhx: 46, rhz: -14, ry: -20, lfx: 34, rfx: -26, lfz: 26, hp: 10, hy: -10 }, 'snap'), K(26, { wyaw: 62, twist: 58, lean: 26 }, 'outCubic'), K(42, { ...RDY }, 'inOutCubic'),
  ], { contacts: [{ frame: 17, kind: 'weapon-contact', socket: 'hammerFace', note: 'sweep contact' }, { frame: 17, kind: 'foot-plant', socket: 'footL' }], amb: 0.2 }),
  kclip('attack_rising', 'Secondary attack — rising upper-cut swing', 'attack', 40, false, [
    K(0, { ...RDY }), K(10, { wa: 160, wyaw: -20, twist: -34, lean: 14, rhx: 22, rhy: -86, rhz: -44, ry: -30, lfx: 22, twoH: 1 }, 'outCubic'),
    K(17, { wa: 20, wyaw: 10, twist: 34, lean: 8, rhx: 40, rhy: -16, rhz: -26, ry: -10, lfx: 34, rfx: -22 }, 'snap'), K(26, { wa: -30, twist: 42, rhy: 6, lean: -2 }, 'outCubic'), K(40, { ...RDY }, 'inOutCubic'),
  ], { contacts: [{ frame: 17, kind: 'weapon-contact', socket: 'hammerFace', note: 'upward contact' }], amb: 0.2 }),
  kclip('attack_overhead', 'Heavy attack — earth-splitting overhead slam', 'attack', 74, false, [
    K(0, { ...RDY }), K(22, { wa: -72, rhx: 6, rhy: 12, rhz: -24, lean: -16, chest: -8, hp: -8, ry: -4, lfz: 26, rfz: -26, twoH: 1, cape: 1.2 }, 'outCubic'), K(32, { lean: -20, wa: -80 }, 'linear'),
    K(40, { wa: 152, rhx: 46, rhy: -62, rhz: -22, lean: 38, chest: 12, hp: 20, ry: -26, lfx: 40, rfx: -28, cape: 1.8 }, 'snap'), K(50, { wa: 160, lean: 34, ry: -22 }, 'outQuad'), K(74, { ...RDY }, 'inOutCubic'),
  ], { contacts: [{ frame: 40, kind: 'impact', socket: 'hammerFace', note: 'ground impact — shock' }, { frame: 40, kind: 'foot-plant', socket: 'footL' }], amb: 0.1 }),
  kclip('dodge', 'Dodge — low shoulder-roll sidestep', 'defense', 30, false, [K(0, { ...RDY }), K(6, { lean: 22, ry: -34, bend: 8 }), K(15, { rz: -52, rx: -24, lean: 26, ry: -38, bend: -18, twoH: 0.5, lfx: 30, rfx: -30, ghost: 1 }, 'snap'), K(30, { ...RDY, rz: -52, rx: -24 }, 'inOutCubic')], { amb: 0.1 }),
  kclip('block', 'Defense — hammer bar guard', 'defense', 60, true, [K(0, { twoH: 1, wa: 90, wyaw: 90, rhx: 22, rhy: -42, rhz: -26, lean: 10, ry: -22, lfz: 28, rfz: -28, lfx: 18, rfx: -22, hp: 8 }), K(30, { ry: -23, lean: 12 }), K(60, { ry: -22 })]),
  kclip('hit', 'Hit reaction — stagger', 'reaction', 30, false, [K(0, { ...RDY }), K(3, { lean: -20, chest: -12, hp: -20, rx: -14, hy: -10, twoH: 0.6, wa: 130, ry: -8 }, 'outQuart'), K(12, { lean: -8, rx: -18 }, 'outQuad'), K(30, { ...RDY, rx: -12 }, 'inOutCubic')], { amb: 0.2 }),
  kclip('injured', 'Injured — wounded slouch', 'reaction', 100, true, [K(0, { lean: 16, chest: 8, hp: 22, ry: -12, lhx: 20, lhy: -44, lhz: 20, lel: 0.5, bend: 4, lfx: 16, rfx: -14, wa: 176 }), K(50, { lean: 19, chest: 11, hp: 26, ry: -15, bend: -4 }), K(100, { lean: 16, chest: 8, hp: 22, ry: -12, bend: 4 })], { amb: 2 }),
  kclip('lightning_strike', 'Signature — lightning strike', 'signature', 110, false, [
    K(0, {}), K(24, { wa: -6, rhx: 12, rhy: 34, rhz: -26, lean: -12, chest: -10, hp: -26, ry: -10, lfz: 26, rfz: -26, lfx: 14, rfx: -18, cape: 1.4, jaw: 0.5 }, 'outBack'),
    K(48, { rhy: 38, jaw: 1, lean: -14, hp: -30, ry: -8 }, 'linear'), K(62, { wa: 22, rhx: 40, rhy: -8, lean: 16, hp: 10, ry: -22, jaw: 0.5 }, 'snap'), K(110, { ...T0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 40, kind: 'effect', socket: 'hammerFace', note: 'sky bolt connects' }, { frame: 62, kind: 'impact', socket: 'hammerFace', note: 'bolt hurled' }], amb: 0.1 }),
  kclip('hammer_throw', 'Signature — hammer throw', 'signature', 84, false, [
    K(0, { ...RDY, twoH: 0 }), K(14, { twoH: 0, wa: -70, twist: -56, rhx: -8, rhy: 4, rhz: -40, lean: -4, lfx: 26, rfx: -26, ry: -18, lhx: 40, lhy: -30, lhz: 22, hp: 4 }, 'outCubic'),
    K(21, { wa: 100, twist: 56, rhx: 56, rhy: -30, rhz: -22, lean: 24, lfx: 40, ry: -24, wDet: 0, wx: 50, wy: 150, wz: -40, wspin: 0, hp: 8 }, 'snap'),
    K(22.5, { wDet: 1, wx: 70, wy: 154, wz: -30, wspin: 0, wa: 0 }, 'linear'), K(40, { wx: 360, wy: 190, wz: -10, wspin: 540, wa: 0, twist: 40, lean: 28 }, 'linear'),
    K(50, { wx: 560, wy: 90, wz: 0, wspin: 780, twist: 30 }, 'inQuad'), K(66, { wx: 560, wy: 80, wspin: 800, twist: 20, lean: 14, rhx: 30, rhy: -50 }, 'linear'), K(84, { wx: 560, wy: 80, wspin: 800, lean: 6 }, 'linear'),
  ], { contacts: [{ frame: 22, kind: 'release', socket: 'handR', note: 'hammer released' }, { frame: 50, kind: 'impact', socket: 'hammerFace', note: 'hammer strikes target' }], amb: 0 }),
  kclip('hammer_recall', 'Signature — hammer recall and catch', 'signature', 80, false, [
    K(0, { ...T0, wDet: 1, wx: 560, wy: 80, wz: 0, wspin: 800, wa: 0, twoH: 0, rhx: 20, rhy: -70, rhz: -30 }), K(14, { rhx: 46, rhy: -20, rhz: -24, lean: -6, hp: -8, lhx: 22, lhy: -50, lhz: 40, jaw: 0.4, wx: 560, wy: 80 }, 'outBack'),
    K(22, { wx: 540, wy: 120, wspin: 760, rhx: 52, rhy: -14, jaw: 0.6 }, 'inQuad'), K(40, { wx: 240, wy: 190, wz: -20, wspin: 400 }, 'linear'), K(52, { wx: 70, wy: 150, wz: -34, wspin: 80, lean: 2 }, 'inQuad'),
    K(54, { wDet: 0, wspin: 0, wa: 20, wx: 60, wy: 150, wz: -34, rhx: 46, rhy: -14 }, 'linear'), K(62, { wa: 60, lean: 10, ry: -16, rhx: 32, rhy: -40 }, 'outQuad'), K(80, { ...T0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 22, kind: 'recall', socket: 'hammerFace', note: 'recall begins' }, { frame: 53, kind: 'weapon-contact', socket: 'handR', note: 'hammer caught' }], amb: 0 }),
  kclip('thunder_shockwave', 'Signature — thunder shockwave', 'signature', 100, false, [
    K(0, { ...RDY }), K(22, { twoH: 1, wa: -78, rhx: 8, rhy: 18, rhz: -22, lean: -18, chest: -8, hp: -12, ry: -8, lfz: 28, rfz: -28, cape: 1.5, jaw: 0.8 }, 'outCubic'),
    K(32, { ry: -4, lean: -22, wa: -84 }, 'linear'), K(40, { wa: 150, rhx: 48, rhy: -66, rhz: -20, lean: 38, chest: 12, hp: 20, ry: -36, lfx: 28, rfx: -34, lfz: 30, rfz: -30, jaw: 0.6, cape: 2 }, 'snap'),
    K(52, { ry: -34, lean: 34, wa: 160 }, 'outQuad'), K(100, { ...RDY }, 'inOutCubic'),
  ], { contacts: [{ frame: 40, kind: 'impact', socket: 'hammerFace', note: 'shockwave origin' }], amb: 0 }),
  kclip('victory', 'Victory — hammer raised, roar', 'emote', 100, true, [K(0, { twoH: 0, wa: -4, rhx: 10, rhy: 30, rhz: -28, lhx: 12, lhy: -30, lhz: 50, lean: -10, chest: -10, hp: -22, jaw: 1, ry: -8 }), K(30, { jaw: 0.3, chest: -7, ry: -5 }), K(60, { jaw: 1, chest: -11, ry: -9 }), K(100, { jaw: 1 })], { amb: 1 }),
  kclip('retreat', 'Retreat — guarded back-step', 'emote', 56, false, [K(0, { ...RDY }), K(14, { ...RDY, rx: -24, lfx: -4, rfx: -34, lfy: 6, lean: 4 }), K(30, { rx: -54, lfx: -26, rfx: -44, lfy: 0, rfy: 8 }), K(44, { rx: -80, lfx: -52, rfx: -62, rfy: 0, lfy: 8 }), K(56, { rx: -92, lfx: -62, rfx: -66, lfy: 0, rfy: 0 })], { amb: 0.2 }),
  kclip('defeat', 'Defeat — kneels on the hammer', 'emote', 84, false, [
    K(0, {}), K(24, { lean: 18, hp: 22, ry: -26, lfx: 20, lhx: 22, lhy: -40, lhz: 24 }, 'outQuad'),
    K(60, { lean: 28, chest: 12, hp: 36, ry: -66, lfx: 30, lfy: 0, rfx: -36, rfy: 20, rfp: 80, rhx: 34, rhy: -46, rhz: -28, lhx: 30, lhy: -44, lhz: 30, wa: 176, jaw: 0.1, cape: 0 }, 'inCubic'), K(84, { ry: -68, hp: 40, lean: 30 }, 'outQuad'),
  ], { amb: 0 }),
].map((c) => [c.id, c]));

export const THOR_ABILITIES: AbilityDef[] = [
  { id: 'lightning-strike', name: 'Lightning Strike', clip: 'lightning_strike', duration: 110, lore: 'proposed', summary: 'A bolt answers the raised hammer, crashes through its head, and is hurled down at the enemy.' },
  { id: 'hammer-throw-recall', name: 'Hammer Throw & Recall', clip: 'hammer_throw', duration: 84, lore: 'proposed', summary: 'The hammer is hurled in a spinning arc, trailing sparks, then recalled to the open hand (use the recall clip).' },
  { id: 'thunder-shockwave', name: 'Thunder Shockwave', clip: 'thunder_shockwave', duration: 100, lore: 'proposed', summary: 'A ground-splitting slam sends a ring of thunder, cracks and debris outward.' },
];

export const TM = {
  skin: mat('tskin', '#c58e68', { shade: '#7a4a3e', light: '#efbd92', outline: '#2a120c', rim: '#ffd6b0' }),
  beard: mat('tbeard', '#a83c20', { shade: '#4e1410', light: '#e0703a', outline: '#1a0604', rim: '#ffb070' }),
  hair: mat('thair', '#8a2e18', { shade: '#3c0e0a', light: '#c95a2a', outline: '#150403' }),
  leather: mat('tleather', '#54372a', { shade: '#24150f', light: '#8c5e44', outline: '#0e0604' }),
  iron: mat('tiron', '#69747f', { shade: '#2c333f', light: '#b5c2cc', outline: '#0a0d12', rim: '#a8d8ff', deep: '#12161d' }),
  bronze: mat('tbronze', '#a8763a', { shade: '#4e3014', light: '#ecc07a', outline: '#1a0e04', rim: '#ffe0a0' }),
  fur: mat('tfur', '#8b7e6e', { shade: '#3c342c', light: '#d2c6b4', outline: '#14100c' }),
  cloak: mat('tcloak', '#46526a', { shade: '#323d52', light: '#8496b4', outline: '#080a10', rim: '#9fc6ff', deep: '#252e40' }),
  cloth: mat('tcloth', '#4a3b2e', { shade: '#1e1610', light: '#86705a', outline: '#0c0804' }),
  wood: mat('twood', '#4b3322', { shade: '#1e120a', light: '#86613f', outline: '#0a0502' }),
};
const BOLT = '#aee6ff';
interface Ex { eye: number; brow: number; jaw: number; squint: number; glow: number }
export const THOR_EXPR: Record<string, Ex> = {
  neutral: { eye: 1, brow: 0.1, jaw: 0, squint: 0.25, glow: 0 },
  angry: { eye: 0.8, brow: 1, jaw: 0.3, squint: 0.4, glow: 0.3 },
  fearful: { eye: 1.35, brow: -0.8, jaw: 0.3, squint: 0, glow: 0 },
  confident: { eye: 0.85, brow: 0.35, jaw: 0.05, squint: 0.35, glow: 0.1 },
  surprised: { eye: 1.5, brow: -0.5, jaw: 0.7, squint: 0, glow: 0 },
  exhausted: { eye: 0.5, brow: -0.3, jaw: 0.2, squint: 0.7, glow: 0 },
  injured: { eye: 0.65, brow: 0.5, jaw: 0.15, squint: 0.6, glow: 0 },
  thunderous: { eye: 0.9, brow: 0.9, jaw: 1, squint: 0.3, glow: 1 },
};

export function thorPose(p: ResolvedProps, tOverride?: number): Pose {
  const pose: Pose = { ...THOR_CLIPS[p.clip].pose(tOverride ?? p.t) };
  pose.lean += p.damage * 5; pose.hp += p.damage * 7;
  if (p.weapon === 'stowed') Object.assign(pose, { wDet: 1, twoH: 0, wx: -24 + pose.rx, wy: 82, wz: 26, wa: 0, wspin: 92, wyaw: 0, wr: 0 });
  return pose;
}

export function renderThor(p: ResolvedProps): RenderOutput {
  const ctx = makeCtx(p, 1.0);
  const view = ctx.view, P = (v: V3) => proj(v, view), fr = p.frame;
  const ex = THOR_EXPR[p.expression];
  const pose = thorPose(p);
  const S = solveHumanoid(pose, TD, TW);
  const cf = S.chestFrame, pf = S.pelvisFrame, hf = S.headFrame;
  const parts: Part[] = [];
  const d0 = P(S.pelvis).d;
  const hasW = p.weapon !== 'absent';
  const dmg = p.damage;
  const at = p.abilityT, aid = p.ability?.id;
  // legs
  for (const side of [1, -1] as const) {
    const hip = side > 0 ? S.hipL : S.hipR, kn = side > 0 ? S.kneeL : S.kneeR, an = side > 0 ? S.ankL : S.ankR, toe = side > 0 ? S.toeL : S.toeR, heel = side > 0 ? S.heelL : S.heelR;
    const th = tube([hip, kn], [10.5, 7.6], TM.cloth, ctx, { ow: 1, capStart: true });
    const sh = tube([kn, an], [7.6, 6], TM.leather, ctx, { ow: 1 });
    const wr = tube([madd(kn, sub(an, kn), 0.25), madd(kn, sub(an, kn), 0.75)], [8, 6.6], TM.leather, ctx, { ow: 0.6, rimOn: false });
    const kg = tube([madd(kn, sub(hip, kn), 0.1), madd(kn, sub(an, kn), 0.12)], [8.6, 8.6], TM.bronze, ctx, { ow: 0.8 });
    const boot = tube([heel, an, toe], [6.8, 6.4, 6], TM.leather, ctx, { ow: 1, sub: 2 });
    const cap = tube([madd(toe, sub(heel, toe), 0.18), toe], [6.4, 6.2], TM.iron, ctx, { ow: 0.8 });
    parts.push({ d: P(kn).d, el: <g>{th.el}{sh.el}{wr.el}{kg.el}{boot.el}{cap.el}</g> });
  }
  // cloak (behind)
  {
    const hem = 34 + pose.ry * 0.2;
    const drag = -(pose.gv * 1.6 + pose.cape * 10);
    const sway = Math.sin(fr * 0.1) * 3 * (0.5 + pose.cape);
    const top = madd(madd(S.neck, S.up, -3), S.fwd, -13);
    const c = [top, add(madd(S.chest, S.fwd, -20), v3(drag * 0.2, 0, 0)), add(v3(S.pelvis.x - 22 + drag * 0.5, S.pelvis.y - 4, S.pelvis.z + sway * 0.4), v3(0, 0, 0)), v3(S.pelvis.x - 20 + drag, hem, S.pelvis.z + sway)];
    const cp = spline3(c, 5);
    const rr = ringsAlong(cp, () => 6, (i, n) => lerp(34, 52, i / (n - 1)), (i) => rotY(v3(1, 0, 0), lerp(cf.yaw, pf.yaw, i / 16)));
    const m = mesh(rr, ctx, { mat: TM.cloak, sides: 10, ow: 0.9 });
    const fl = meshLines(rr, [Math.PI / 2 - 0.6, Math.PI / 2 - 0.2, Math.PI / 2 + 0.2, Math.PI / 2 + 0.6, Math.PI * 1.5 - 0.4, Math.PI * 1.5 + 0.4], ctx, { from: 2 });
    parts.push({ d: d0 - 30, el: <g>{m.el}<path d={fl} stroke="#0a0d14" strokeWidth={0.5} fill="none" opacity={0.5} /></g> });
  }
  // torso: cuirass + tassets
  const tp = spline3([madd(S.pelvis, S.up, -6), S.pelvis, S.chest, madd(S.neck, S.up, -8), madd(S.neck, S.up, 2)], 5);
  const TRU = [19, 22, 25, 27, 25, 19, 11], TRV = [27, 30, 36, 44, 41, 28, 14];
  const pr = (a: number[], i: number, n: number) => { const x = (i / (n - 1)) * (a.length - 1), k = Math.min(a.length - 2, Math.floor(x)); return lerp(a[k], a[k + 1], x - k); };
  const br = 1 + Math.sin(fr * 0.08) * 0.012;
  const tR = ringsAlong(tp, (i, n) => pr(TRU, i, n) * br, (i, n) => pr(TRV, i, n) * br, (i, n) => rotY(v3(1, 0, 0), lerp(pf.yaw, cf.yaw, i / (n - 1))));
  const torso = mesh(tR, ctx, { mat: TM.leather, sides: 20, ow: 1.1, faceMat: (i, j) => (i > 5 && i < 21 && (i % 5 === 0 ? TM.bronze : (j > 14 || j < 5) && i > 8 ? TM.iron : null)) || null, edge: { color: '#0a0604', w: 0.2, a: 0.14 } });
  const rivets = meshLines(tR, [-0.5, -0.25, 0, 0.25, 0.5], ctx, { from: 6, to: 20 });
  parts.push({ d: d0, el: <g>{torso.el}<path d={rivets} stroke="#ecc07a" strokeWidth={0.7} strokeDasharray="0.1 5" strokeLinecap="round" fill="none" opacity={0.85} /></g> });
  {
    const sk = [madd(S.pelvis, S.up, 4), S.pelvis, add(S.pelvis, v3(0, -24, 0)), add(S.pelvis, v3(pose.gv * -0.5, -40, 0))];
    const sr = ringsAlong(spline3(sk, 3), (i, n) => lerp(21, 27, i / (n - 1)), (i, n) => lerp(30, 36, i / (n - 1)), rotY(v3(1, 0, 0), pf.yaw));
    const m = mesh(sr, ctx, { mat: TM.cloth, sides: 14, ow: 1, faceMat: (i) => (i % 6 === 5 ? TM.bronze : null) });
    parts.push({ d: d0 - 3, el: m.el });
    const belt = tube([madd(S.pelvis, S.up, 2), madd(S.pelvis, S.up, 2)].map((v, i) => madd(v, S.fwd, i)), [0, 0], TM.leather, ctx, { ow: 0 });
    void belt;
    const bq = P(add(S.pelvis, euler(v3(24, 4, 0), pf.yaw, pf.pitch, 0)));
    parts.push({ d: P(S.pelvis).d + 28, el: <g transform={`translate(${n1(bq.x)} ${n1(bq.y)})`}><rect x={-6} y={-5} width={12} height={10} rx={2} fill="#a8763a" stroke="#1a0e04" strokeWidth={1} /><circle r={2.3} fill="#ecc07a" stroke="#4e3014" strokeWidth={0.6} /></g> });
  }
  // fur mantle + pauldrons
  {
    const mc = spline3([madd(S.neck, S.up, 0), madd(S.neck, S.up, -8), madd(S.neck, S.up, -20)], 4);
    const mr = ringsAlong(mc, (i, n) => lerp(17, 29, smooth(0, 1, i / (n - 1))), (i, n) => lerp(30, 53, smooth(0, 1, i / (n - 1))), rotY(v3(1, 0, 0), cf.yaw));
    const m = mesh(mr, ctx, { mat: TM.fur, sides: 20, ow: 1, edge: { color: '#14100c', w: 0.25, a: 0.25 } });
    parts.push({ d: d0 + 0.5, el: m.el });
    const last = mr[mr.length - 1];
    for (let k = 0; k < 18; k++) {
      const th = (k / 18) * TAU;
      const b = add(last.c, add(mul(last.u, last.ru * Math.cos(th) * 0.96), mul(last.v, last.rv * Math.sin(th) * 0.96)));
      const L = 7 + hash(k) * 6;
      const rad = norm(sub(b, last.c));
      const pts = [b, add(add(b, mul(rad, 2)), v3(0, -L * 0.5, 0)), add(add(b, mul(rad, 3.5)), v3(Math.sin(fr * 0.1 + k) * 1, -L, 0))];
      const rr = ringsAlong(pts, () => 1, (i, n) => 3.2 * (1 - i / (n - 1)) + 0.3, rad);
      const mm = mesh(rr, ctx, { mat: TM.fur, sides: 4, ow: 0.6 });
      parts.push({ d: d0 + 0.5 + (mm.d - d0) * 0.001, el: mm.el });
    }
    for (const side of [1, -1] as const) {
      const sh = side > 0 ? S.shL : S.shR;
      const pc = [madd(add(sh, mul(S.left, side * 4)), S.up, 6), madd(add(sh, mul(S.left, side * 10)), S.up, 1), madd(add(sh, mul(S.left, side * 14)), S.up, -9)];
      const pr2 = ringsAlong(spline3(pc, 3), (i, n) => lerp(9, 12, Math.sin((i / (n - 1)) * Math.PI)), (i, n) => lerp(14, 20, Math.sin((i / (n - 1)) * Math.PI)) + 1, S.fwd);
      const pm = mesh(pr2, ctx, { mat: TM.bronze, sides: 12, ow: 1, capStart: true, capEnd: true, edge: { color: '#1a0e04', w: 0.3, a: 0.4 } });
      parts.push({ d: P(sh).d + 4, el: pm.el });
    }
  }
  // arms
  const armP = (side: 1 | -1) => {
    const sh = side > 0 ? S.shL : S.shR, el = side > 0 ? S.elL : S.elR, ha = side > 0 ? S.haL : S.haR;
    const up = tube([sh, el], [10.5, 8.2], TM.skin, ctx, { ow: 1, capStart: true });
    const sl = tube([sh, madd(sh, sub(el, sh), 0.55)], [11.3, 10.2], TM.leather, ctx, { ow: 0.8, capEnd: false });
    const fo = tube([el, ha], [8, 6.4], TM.skin, ctx, { ow: 1 });
    const bc = tube([madd(el, sub(ha, el), 0.35), madd(el, sub(ha, el), 0.92)], [8.4, 7.3], TM.iron, ctx, { ow: 0.9, capEnd: true });
    return { d: P(el).d + 6, el: <g>{up.el}{sl.el}{fo.el}{bc.el}</g> };
  };
  parts.push(armP(1), armP(-1));
  const fist = (side: 1 | -1, ha: V3, el: V3, grip: boolean) => {
    const ax = grip ? S.wAxis : norm(sub(ha, el));
    const c = grip ? ha : madd(ha, ax, 4);
    const f = tube([madd(c, ax, -4.5), madd(c, ax, 4.5)], [6.4, 6.4], TM.skin, ctx, { ow: 0.9 });
    const kn = tube([madd(c, ax, -3.5), madd(c, ax, 3.5)].map((v) => add(v, mul(S.fwd, 4.5))), [3.6, 3.6], TM.skin, ctx, { ow: 0.5 });
    parts.push({ d: P(ha).d + 8, el: <g>{f.el}{kn.el}</g> });
    void side;
  };
  const gR = hasW && pose.wDet < 0.5, gL = gR && pose.twoH > 0.5;
  fist(-1, S.haR, S.elR, gR); fist(1, S.haL, S.elL, gL);

  // head
  const HL = (x: number, y: number, z: number) => add(S.head, euler(v3(x, y, z), hf.yaw, hf.pitch, hf.roll));
  const HN = (x: number, y: number, z: number) => projVec(euler(norm(v3(x, y, z)), hf.yaw, hf.pitch, hf.roll), view);
  const hUp = euler(v3(0, 1, 0), hf.yaw, hf.pitch, hf.roll), hFwd = euler(v3(1, 0, 0), hf.yaw, hf.pitch, hf.roll);
  const hd = P(S.head).d;
  const neckT = tube([S.neck, madd(S.neck, hUp, 10)], [8.4, 8], TM.skin, ctx, { ow: 1 });
  parts.push({ d: d0 + 1, el: neckT.el });
  const sx = [-11, -6, 0, 6, 11.5], sy = [0, 1, 1.2, 0.2, -2.2];
  const hr = ringsAlong(spline3(sx.map((x, i) => HL(x, sy[i], 0)), 3), (i, n) => pr([6, 14.5, 15.5, 14.5, 8.5, 3], i, n), (i, n) => pr([5, 12, 12.8, 12, 8, 3], i, n), hUp);
  const head = mesh(hr, ctx, { mat: TM.skin, sides: 14, capStart: true, capEnd: true, ow: 1, edge: { color: '#2a120c', w: 0.12, a: 0.12 } });
  const hair = mesh(ringsAlong(spline3([HL(-12, 4, 0), HL(-4, 8.5, 0), HL(5, 8.8, 0), HL(10.5, 5.2, 0)], 3), (i, n) => pr([4, 8, 8, 4], i, n), (i, n) => pr([7, 14, 14, 11], i, n), hUp), ctx, { mat: TM.hair, sides: 12, ow: 0.9, edge: { color: '#150403', w: 0.15, a: 0.2 } });
  const hairBack = mesh(ringsAlong(spline3([HL(-6, 6, 0), HL(-12, -2, 0), HL(-14 - pose.gv * 0.4, -16, 0), HL(-14 - pose.gv, -28, 0)], 4), (i, n) => pr([8, 8.5, 7, 3], i, n), (i, n) => pr([13, 13.5, 11, 6], i, n), hFwd), ctx, { mat: TM.hair, sides: 12, ow: 0.9 });
  parts.push({ d: hd - 2, el: hairBack.el });
  parts.push({ d: hd, el: head.el });
  parts.push({ d: hd + 0.5, el: hair.el });
  for (let k = 0; k < 4; k++) {
    const z = (k - 1.5) * 5, w = Math.sin(fr * 0.12 + k) * 2;
    const sp = [HL(-3, 9, z), HL(-10, 6, z * 1.2), HL(-17 - pose.gv * 0.6 + w, -4, z * 1.3), HL(-20 - pose.gv + w * 1.4, -17, z * 1.2 + w)];
    const t = tube(sp, [2.6, 2.4, 2, 0.8], TM.hair, ctx, { ow: 0.5, sub: 3 });
    parts.push({ d: hd - 1.5 + k * 0.1, el: t.el });
  }
  // circlet
  const loop: V3[] = [];
  for (let k = 0; k <= 16; k++) { const a = (k / 16) * TAU; loop.push(HL(Math.cos(a) * 12.4, 4.4, Math.sin(a) * 12.8)); }
  const circ = tube(loop, loop.map(() => 1.2), TM.iron, ctx, { ow: 0.5, sub: 1 });
  parts.push({ d: hd + 3, el: circ.el });
  // beard + braids
  const bc = [HL(7, -8, 0), HL(9.5, -14, 0), HL(11, -22, 0), HL(12.5, -34 - Math.abs(pose.gv) * 0.2, 0)];
  const bRings = ringsAlong(spline3(bc, 4), (i, n) => pr([8, 9, 8.5, 6.5, 2], i, n), (i, n) => pr([13, 13, 11, 8, 2.5], i, n), hFwd);
  const beard = mesh(bRings, ctx, { mat: TM.beard, sides: 12, ow: 0.9, edge: { color: '#1a0604', w: 0.15, a: 0.3 } });
  parts.push({ d: hd + 2, el: beard.el });
  const bf = meshLines(bRings, [-0.9, -0.45, 0, 0.45, 0.9], ctx, {});
  parts.push({ d: hd + 2.1, el: <path d={bf} stroke="#4e1410" strokeWidth={0.45} fill="none" opacity={0.7} /> });
  for (const s of [1, -1]) {
    const sw = Math.sin(fr * 0.09 + s) * 1.6;
    const bp = [HL(11.6, -12, s * 3.8), HL(13.4, -24, s * 3.4 + sw * 0.4), HL(14.6, -38, s * 3 + sw), HL(15.4, -48, s * 2.6 + sw * 1.4)];
    const bt = tube(bp, [2.6, 2.4, 2, 1.2], TM.beard, ctx, { ow: 0.6, sub: 4 });
    const beads = [0.3, 0.62, 0.95].map((f) => P(add(bp[1], mul(sub(bp[3], bp[1]), f * 0.9))));
    parts.push({ d: hd + 3, el: <g>{bt.el}{beads.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={1.5} fill="#ecc07a" stroke="#4e3014" strokeWidth={0.3} />)}</g> });
  }
  // face features
  const ov: React.ReactNode[] = [];
  const jaw = clamp(pose.jaw + ex.jaw);
  const cen = P(HL(10, 0, 0));
  const brow = ex.brow;
  for (const s of [1, -1] as const) {
    const f = HN(0.8, 0.1, s * 0.6).z;
    if (f < 0.07) continue;
    const q = P(HL(10.6, 1.6, s * 5.3));
    const inw = Math.sign(cen.x - q.x) || 1;
    const rx = 2.9 * Math.max(0.35, f), ry = Math.max(0.5, 1.9 * ex.eye * (1 - ex.squint * 0.45));
    ov.push(<g key={'e' + s} transform={`translate(${n1(q.x)} ${n1(q.y)}) rotate(${n1(inw * brow * 10)})`}>
      <ellipse rx={rx + 0.5} ry={ry + 0.5} fill="#2a120c" />
      <ellipse rx={rx} ry={ry} fill="#e9e3d6" />
      <circle cx={0} cy={0} r={Math.min(ry, 1.5)} fill={ex.glow > 0.5 ? '#bfe9ff' : '#4a7fa0'} />
      <circle cx={0} cy={0} r={Math.min(ry, 1.5) * 0.5} fill="#06121a" />
      {ex.glow > 0 && <Glow id={`${ctx.uid}te${s}`} x={0} y={0} r={7 * ex.glow} color={BOLT} a={0.6 * ex.glow} />}
      <path d={`M${-rx - 0.8} ${-ry * 0.3}Q0 ${-ry * 1.7} ${rx + 0.8} ${-ry * 0.1}`} stroke="#2a120c" strokeWidth={0.7} fill="none" />
    </g>);
    const b0 = P(HL(9.8, 4.4 + (brow > 0 ? -brow * 0.9 : -brow * 1.2) * 0, s * 8.6)), b1 = P(HL(11.8, 3.6 - brow * 1.5, s * 1.8));
    ov.push(<path key={'b' + s} d={`M${n1(b0.x)} ${n1(b0.y - 1.2 + brow * 0.6)}L${n1(b1.x)} ${n1(b1.y)}`} stroke="#6e1f12" strokeWidth={2.4} strokeLinecap="round" />);
  }
  if (HN(1, 0, 0).z > 0.05) {
    const n0 = P(HL(12.2, 1.5, 0)), n1_ = P(HL(14.4, -3.4, 0));
    ov.push(<path key="nose" d={`M${n1(n0.x)} ${n1(n0.y)}L${n1(n1_.x)} ${n1(n1_.y)}`} stroke="#9a6446" strokeWidth={2.6} strokeLinecap="round" />);
    const m = P(HL(11.6, -7.2, 0));
    ov.push(<ellipse key="mouth" cx={m.x} cy={m.y + jaw * 1.2} rx={4.4 * Math.max(0.4, HN(1, 0, 0).z)} ry={0.5 + jaw * 3} fill="#2a0a0a" />);
    if (jaw > 0.4) ov.push(<rect key="teeth" x={m.x - 3} y={m.y - jaw * 1.2} width={6} height={1.2} fill="#f2ead8" rx={0.4} />);
    for (const s of [1, -1]) { const a = P(HL(11.5, -5.2, s * 0.5)), b = P(HL(9.5, -7.4 - jaw, s * 7)); ov.push(<path key={'m' + s} d={`M${n1(a.x)} ${n1(a.y)}Q${n1((a.x + b.x) / 2)} ${n1((a.y + b.y) / 2 + 1.6)} ${n1(b.x)} ${n1(b.y)}`} stroke="#a83c20" strokeWidth={2.4} strokeLinecap="round" fill="none" />); }
    const sc = [P(HL(9, 3, 8.6)), P(HL(10.4, -4.2, 7.6))];
    ov.push(<path key="scar" d={pathOf(sc)} stroke="#8a3a34" strokeWidth={0.9} strokeLinecap="round" />);
    ov.push(<path key="scar2" d={pathOf([P(HL(9.6, 0.6, 8.6)), P(HL(9.4, -1.6, 7.8))]).replace('M', 'M')} stroke="#e8b898" strokeWidth={0.5} />);
  }
  parts.push({ d: hd + 40, el: <g>{ov}</g> });
  if (dmg > 0.2) { const w = P(HL(10, -1, -8)); parts.push({ d: hd + 41, el: <path d={`M${n1(w.x)} ${n1(w.y)}l3 5l-2 4`} stroke="#8a1a1a" strokeWidth={1.2} fill="none" opacity={dmg} strokeLinecap="round" /> }); }

  // hammer
  const hammerTop = hasW ? madd(S.wButt, S.wAxis, HANDLE) : S.wButt;
  const faceC = madd(S.wButt, S.wAxis, HANDLE - 2);
  if (hasW) {
    const a = S.wAxis, lat = S.wLat, f = S.wFwd;
    const at_ = (s: number) => madd(S.wButt, a, s);
    const handle = tube([at_(-2), at_(30), at_(HANDLE)], [3.2, 3.4, 3.4], TM.wood, ctx, { ow: 0.9, sub: 1 });
    const wraps = [[8, 24], [34, 42]].map(([s0, s1]) => tube([at_(s0), at_(s1)], [3.9, 3.9], TM.leather, ctx, { ow: 0.7 }));
    const pommel = tube([at_(-5), at_(-1)], [3.8, 4.6], TM.bronze, ctx, { ow: 0.8 });
    const loopP: V3[] = [];
    for (let k = 0; k <= 10; k++) { const th = (k / 10) * TAU; loopP.push(add(at_(-8), add(mul(f, Math.cos(th) * 2.6), mul(a, Math.sin(th) * 4.2 - 4)))); }
    const thong = tube(loopP, loopP.map(() => 0.5), TM.leather, ctx, { ow: 0.3, sub: 1 });
    const hc = at_(HANDLE + 5);
    const pts = [-20, -16, -12, 12, 16, 20].map((s) => madd(hc, lat, s));
    const hr_ = ringsAlong(pts, (_i) => [5.5, 8, 9, 9, 8, 5.5][_i] ?? 8, (_i) => [5, 7.2, 8, 8, 7.2, 5][_i] ?? 7, a);
    const hm = mesh(hr_, ctx, { mat: TM.iron, sides: 4, phase: Math.PI / 4, capStart: true, capEnd: true, ow: 1.2, faceMat: (i) => (i === 0 || i === 4 ? TM.bronze : i === 2 ? TM.iron : null) });
    const glow = 0.35 + 0.65 * (aid === 'lightning-strike' && at !== null ? flash(at, 40, 40) + flash(at, 62, 12) : 0) + (ex.glow > 0.5 ? 0.3 : 0);
    const gl: React.ReactNode[] = [];
    for (const sg of [1, -1]) {
      if (projVec(mul(f, sg), view).z < 0.15) continue;
      for (let k = 0; k < 3; k++) {
        const c = madd(madd(hc, lat, (k - 1) * 8.5), f, sg * 8.3);
        const q1 = P(madd(c, a, 3.2)), q2 = P(madd(c, a, -3.2)), q3 = P(madd(madd(c, a, 0), lat, 2.4));
        gl.push(<path key={`${sg}${k}`} d={pathOf([q1, q2]) + pathOf([P(madd(c, a, 0.5)), q3])} stroke={BOLT} strokeWidth={0.7} strokeLinecap="round" fill="none" opacity={clamp(glow)} />);
      }
    }
    const hq = P(hc);
    const dd = P(at_(30)).d;
    parts.push({ d: dd, el: <g>{thong.el}{handle.el}{wraps.map((w, i) => <g key={i}>{w.el}</g>)}{pommel.el}</g> });
    parts.push({ d: P(hc).d + 3, el: <g><Glow id={`${ctx.uid}hg`} x={hq.x} y={hq.y} r={22} color={BOLT} a={clamp(glow) * 0.45 * p.lighting.glow} />{hm.el}{gl}</g> });
  }

  // ----- abilities VFX
  const back: React.ReactNode[] = [], front: React.ReactNode[] = [];
  const g = p.lighting.glow;
  const TGT = v3(250, 0, 0);
  const tgtFront = P(TGT).d > 0;
  if (at !== null && aid === 'lightning-strike') {
    const hq = P(faceC);
    const sky = P(v3(faceC.x + 20, 700, faceC.z));
    const cH = flash(at, 42, 8);
    (tgtFront ? front : back).push(<g key="t">{p.targetProxy ? TargetProxy(ctx, TGT, 180, { alpha: 0.4, tilt: at > 64 ? -10 * Math.min(1, (at - 64) / 4) : 0 }) : null}</g>);
    if (at > 20 && at < 62) {
      const gl = clamp((at - 20) / 20);
      back.push(<g key="cl"><Glow id={`${ctx.uid}cl`} x={sky.x} y={sky.y} r={190} color="#6c7cc8" inner="#cfe0ff" a={0.55 * gl * g} />{[0, 1, 2].map((k) => <Glow key={k} id={`${ctx.uid}cl${k}`} x={sky.x + (k - 1) * 90} y={sky.y - 20 + k * 10} r={120} color="#2d3556" inner="#4a5688" a={0.7 * gl} />)}</g>);
    }
    if (at >= 40 && at < 62) front.push(<g key="sky"><Lightning a={sky} b={{ x: hq.x, y: hq.y }} seed={3} t={at} color={BOLT} width={2.6} jag={26} branches={4} alpha={clamp(1.2 - (at - 40) / 22)} /></g>);
    if (cH > 0) front.push(<Glow key="fh" id={`${ctx.uid}fh`} x={hq.x} y={hq.y} r={130 * cH} color={BOLT} a={0.9 * cH} />);
    if (at >= 62 && at < 84) {
      const tq = P(add(TGT, v3(0, 110, 0)));
      front.push(<g key="hurl"><Lightning a={hq} b={tq} seed={9} t={at} color={BOLT} width={3} jag={18} branches={3} alpha={clamp(1.1 - (at - 62) / 22)} />{Shock(ctx, { center: v3(TGT.x, 1, 0), t: at - 64, dur: 20, maxR: 130, color: BOLT, width: 3 })}{Particles(ctx, { origin: add(TGT, v3(0, 100, 0)), count: 40, seed: 5, t: at - 64, spawn: 6, life: 20, speed: 3.2, spread: 1.5, size: 1.8, color: BOLT, color2: '#fff', streak: 2, grav: -0.08, cone: 2 })}</g>);
    }
    if (at >= 40 && at < 90) {
      const arc = [];
      for (let k = 0; k < 6; k++) { const a = pose.rx + 0, bpt = P(madd(S.chest, v3(Math.cos(k * 1.7 + at * 0.4) * 30, Math.sin(k * 2.3 + at) * 40, Math.sin(k * 1.7 + at * 0.4) * 24), 1)); arc.push(<Lightning key={k} a={P(S.chest)} b={bpt} seed={k * 5} t={at} width={0.9} jag={6} branches={0} color={BOLT} alpha={0.8 * (1 - smooth(70, 90, at))} />); void a; }
      front.push(<g key="arcs">{arc}</g>);
    }
  }
  if (at !== null && aid === 'hammer-throw-recall') {
    (tgtFront ? front : back).push(<g key="t">{p.targetProxy ? TargetProxy(ctx, v3(590, 0, 0), 180, { alpha: 0.4 }) : null}</g>);
    const trail: V3[] = [];
    for (let q = 0; q < 10; q++) { const tp2 = THOR_CLIPS[p.clip].pose(p.t - q * 1.4); if (tp2.wDet > 0.5) trail.push(v3(S.pelvis.x - pose.rx + tp2.wx + pose.rx * 0 + 0, tp2.wy + 8, tp2.wz)); }
    if (trail.length > 2) front.push(<g key="trail">{Ribbon(ctx, trail, 14, BOLT, 0.35 * g, 0.5)}{Ribbon(ctx, trail, 4, '#fff', 0.8, 0.2)}{Particles(ctx, { origin: trail[0], count: 24, seed: 4, t: 8, spawn: 4, life: 8, speed: 2, spread: 1.5, size: 1.4, color: BOLT, streak: 1.5, a: 0.9 })}</g>);
    const ip = flash(at, 50, 6);
    if (ip > 0) front.push(<g key="imp">{Shock(ctx, { center: v3(590, 1, 0), t: at - 50, dur: 18, maxR: 120, color: BOLT, width: 3 })}<Glow id={`${ctx.uid}ip`} x={P(v3(590, 90, 0)).x} y={P(v3(590, 90, 0)).y} r={100 * ip} color={BOLT} a={0.9 * ip} /></g>);
  }
  if (at !== null && aid === 'thunder-shockwave') {
    const a = at - 40;
    const C = v3(S.pelvis.x + 90, 1, 0);
    if (a > -2) {
      front.push(<g key="sw">{Shock(ctx, { center: C, t: a, dur: 36, maxR: 520, color: BOLT, width: 6 })}{Shock(ctx, { center: C, t: a - 6, dur: 36, maxR: 380, color: '#8ec8ff', width: 4 })}{Shock(ctx, { center: C, t: a - 12, dur: 36, maxR: 240, color: '#fff', width: 3 })}</g>);
      const cr: string[] = [];
      for (let k = 0; k < 12; k++) {
        const an = (k / 12) * TAU + hash(k) * 0.3, len = 520 * ease.outCubic(clamp(a / 22)) * (0.6 + hash(k + 9) * 0.5);
        const pts: V2[] = [];
        for (let q = 0; q <= 8; q++) { const r = (q / 8) * len, off = (hash(k * 11 + q) - 0.5) * 22; pts.push(P(v3(C.x + Math.cos(an) * r - Math.sin(an) * off, 1, C.z + Math.sin(an) * r + Math.cos(an) * off))); }
        cr.push(pathOf(pts));
      }
      back.push(<g key="cr" fill="none" strokeLinecap="round" opacity={1 - smooth(50, 80, a)}><path d={cr.join('')} stroke={BOLT} strokeWidth={5} opacity={0.4} /><path d={cr.join('')} stroke="#fff" strokeWidth={1.5} /></g>);
      front.push(<g key="debris">{Particles(ctx, { origin: C, count: 70, seed: 21, t: a, spawn: 8, life: 40, speed: 5.5, spread: 1.4, dir: v3(0, 1, 0), size: 3.2, color: '#6e6256', color2: '#aa9a84', grav: -0.22, a: 0.95, cone: 1.6 })}{Particles(ctx, { origin: C, count: 40, seed: 31, t: a, spawn: 8, life: 30, speed: 7, spread: 1.6, dir: v3(0, 0.3, 0), size: 1.6, color: BOLT, color2: '#fff', streak: 2.2, grav: -0.12, cone: 2.4 })}</g>);
      const fl = flash(a, 0, 5);
      if (fl > 0) { const cq = P(C); front.push(<Glow key="fl" id={`${ctx.uid}sf`} x={cq.x} y={cq.y - 10} r={280 * fl} color={BOLT} a={0.8 * fl} />); }
      if (a > 0) back.push(<g key="rc">{RuneCircle(ctx, { center: C, r: 150, t: a, color: BOLT, alpha: 0.7 * (1 - smooth(30, 70, a)), spin: 0.05, glyphs: 12, width: 1.4 })}</g>);
    }
  }
  // sockets, rig
  const sk: Socket[] = [];
  const sa = (id: string, kind: Socket['kind'], v: V3) => { const q = P(v); sk.push({ id, kind, x: q.x, y: q.y, depth: q.d }); };
  sa('groundAnchor', 'ground', v3(0, 0, 0)); sa('footL', 'ground', S.ankL); sa('footR', 'ground', S.ankR); sa('handR', 'weapon-contact', S.haR); sa('handL', 'weapon-contact', S.haL);
  sa('chest', 'body', S.chest); sa('eyeL', 'effect', HL(11, 1.6, 5.3)); sa('eyeR', 'effect', HL(11, 1.6, -5.3));
  if (hasW) { sa('hammerButt', 'weapon-contact', S.wButt); sa('hammerHead', 'weapon-contact', hammerTop); sa('hammerFace', 'weapon-contact', madd(hammerTop, S.wFwd, 8)); }
  const seg = (a: V3, b: V3): [number, number, number, number] => { const A = P(a), B = P(b); return [A.x, A.y, B.x, B.y]; };
  const rig = {
    bones: [seg(S.pelvis, S.chest), seg(S.chest, S.neck), seg(S.neck, S.head), seg(S.shL, S.elL), seg(S.elL, S.haL), seg(S.shR, S.elR), seg(S.elR, S.haR), seg(S.hipL, S.kneeL), seg(S.kneeL, S.ankL), seg(S.hipR, S.kneeR), seg(S.kneeR, S.ankR), seg(S.shL, S.shR), seg(S.hipL, S.hipR), ...(hasW ? [seg(S.wButt, hammerTop)] : [])],
    joints: [S.pelvis, S.chest, S.neck, S.head, S.shL, S.shR, S.elL, S.elR, S.haL, S.haR, S.hipL, S.hipR, S.kneeL, S.kneeR, S.ankL, S.ankR].map((v) => { const q = P(v); return [q.x, q.y] as [number, number]; }),
  };
  void cross; void DEG; void lerp;
  return { node: <g opacity={pose.ghost}><g>{back}</g><Layered parts={parts} /><g>{front}</g></g>, sockets: sk, rig, ground: { rx: 52, ry: 11 } };
}
