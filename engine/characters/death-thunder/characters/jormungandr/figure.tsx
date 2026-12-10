// JÖRMUNGANDR — spline-articulated world serpent: head-led centerline (neck Bézier + travelling-wave body + helix constriction),
// ring-lofted scale mesh with belly plates and rune bands, fully rigged skull (hinged jaw, horns, frill, fangs) and signature VFX.
import React from 'react';
import { Key, Pose, TAU, V3, add, addPose, clamp, ease, euler, hash, keyed, lerp, madd, mul, norm, proj, projVec, smooth, sub, v3, n1 } from '../../runtime/core';
import { Glow, Layered, Part, makeCtx, mesh, pathOf, ringsAlong, tube } from '../../runtime/draw';
import { mat } from '../../runtime/style';
import { Particles, Shock, flash } from '../../runtime/vfx';
import type { AbilityDef, ClipDef, ContactFrame, RenderOutput, ResolvedProps, Socket } from '../../runtime/types';

const R0 = 430;
const J0: Pose = { rx: 0, rz: 0, hx: 2300, hy: 3500, hz: 0, hp: 22, hyaw: 0, jaw: 0, hood: 0.35, amp: 1000, cyc: 1, tail: 0, coil: 0, glow: 1, sink: 0, eyeO: 1, breath: 0, gv: 0, shake: 0, ghost: 1 };
const K = (t: number, p: Pose, e?: Key[2]): Key => [t, p, e];
function clip(id: string, label: string, category: ClipDef['category'], duration: number, loop: boolean, keys: Key[], o: { contacts?: ContactFrame[]; cyc?: number; amb?: number } = {}): ClipDef {
  return {
    id, label, category, duration, loop, contacts: o.contacts,
    pose: (t) => {
      const p = keyed(t, keys, J0);
      const ph = (t / duration) * TAU;
      const a = o.amb ?? 1;
      return addPose(p, { ph: (t / duration) * TAU * (o.cyc ?? 1), hy: Math.sin(ph) * 120 * a, hx: Math.sin(ph * 2) * 90 * a, breath: Math.sin(ph) * a });
    },
  };
}
export const SERPENT_CLIPS: Record<string, ClipDef> = Object.fromEntries([
  clip('idle', 'Idle — swaying rear', 'idle', 160, true, [K(0, {}), K(80, { hx: 2000, hy: 3800, hyaw: 10, hz: 500, hood: 0.5 }), K(160, {})]),
  clip('breathe', 'Ambient — tidal breathing', 'idle', 200, true, [K(0, { hy: 3000, hp: 18, amp: 1300 }), K(100, { hy: 3200, hp: 14, hood: 0.7, amp: 1500 }), K(200, { hy: 3000, hp: 18, amp: 1300 })], { amb: 2 }),
  clip('slither', 'Walk — ground slither', 'locomotion', 120, true, [K(0, { hx: 1700, hy: 1500, hp: 10, amp: 1400, gv: 20, hood: 0.15 }), K(120, { hx: 1700, hy: 1500, hp: 10, amp: 1400, gv: 20, hood: 0.15 })], { cyc: 1, amb: 0.4 }),
  clip('surge', 'Run — surging pursuit', 'locomotion', 60, true, [K(0, { hx: 2800, hy: 1050, hp: 4, amp: 1050, gv: 70, jaw: 0.15, hood: 0.1, glow: 1.3 }), K(60, { hx: 2800, hy: 1050, hp: 4, amp: 1050, gv: 70, jaw: 0.15, hood: 0.1, glow: 1.3 })], { cyc: 3, amb: 0.3 }),
  clip('turn', 'Turn — head arcs around', 'locomotion', 70, false, [K(0, {}), K(14, { hz: 1200, hyaw: 14, hx: 1800 }), K(44, { hz: -3200, hyaw: -78, hx: 1500, hy: 3100, hood: 0.7 }, 'inOutCubic'), K(70, { hz: -3000, hyaw: -90, hx: 1500, hy: 3300 }, 'outCubic')]),
  clip('alert', 'Alert — hood flares, eyes lock', 'idle', 70, false, [K(0, {}), K(16, { hy: 4900, hp: 10, hood: 1.1, glow: 1.6, jaw: 0.1, hx: 1900 }, 'outBack'), K(40, { hyaw: 18, hz: 400 }), K(70, { hyaw: -10, hz: -300 })]),
  clip('ready', 'Ready — coiled to strike', 'idle', 80, true, [K(0, { hx: 300, hy: 3300, hp: 34, hood: 0.9, jaw: 0.25, amp: 1500, glow: 1.3 }), K(40, { hx: 120, hy: 3400, hp: 36, jaw: 0.35 }), K(80, { hx: 300, hy: 3300, hp: 34, jaw: 0.25 })]),
  clip('attack_strike', 'Basic attack — lunging bite', 'attack', 46, false, [
    K(0, { hx: 300, hy: 3300, hp: 34, hood: 0.9, jaw: 0.25, amp: 1500 }), K(9, { hx: -500, hy: 3500, hp: 30, jaw: 0.4, hood: 1.0 }, 'outCubic'),
    K(15, { hx: 4900, hy: 900, hp: 20, jaw: 1, amp: 1200, hood: 1.1 }, 'snap'), K(18, { hx: 5100, hy: 780, jaw: 0.1, hp: 24 }, 'inQuad'), K(46, { ...J0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 17, kind: 'weapon-contact', socket: 'jawTip', note: 'bite closes' }], amb: 0.1 }),
  clip('attack_lash', 'Secondary attack — tail lash', 'attack', 56, false, [
    K(0, { hy: 4300, hood: 0.9, tail: 0, hp: 14 }), K(16, { tail: -1, hyaw: 20, hy: 4500 }, 'outCubic'), K(26, { tail: 1.2, hyaw: -10, hy: 4300, glow: 1.4 }, 'snap'), K(36, { tail: 0.8 }, 'outQuad'), K(56, { ...J0, tail: 0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 26, kind: 'impact', socket: 'tailTip', note: 'lash sweep' }], amb: 0.1 }),
  clip('attack_slam', 'Heavy attack — titanic crash', 'attack', 78, false, [
    K(0, { ...J0 }), K(24, { hx: -400, hy: 6300, hp: -8, jaw: 1, hood: 1.3, glow: 1.6 }, 'outCubic'), K(32, { hx: -300, hy: 6400, jaw: 1 }, 'linear'),
    K(40, { hx: 3500, hy: 520, hp: 66, jaw: 0.5, hood: 1.1, shake: 1 }, 'snap'), K(48, { hx: 3700, hy: 450, hp: 70, jaw: 0.1, shake: 0.4 }, 'outQuad'), K(78, { ...J0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 40, kind: 'impact', socket: 'jawTip', note: 'head hits ground — quake' }], amb: 0.05 }),
  clip('dodge', 'Dodge — sidewinding evasion', 'defense', 34, false, [K(0, {}), K(8, { hz: 600, hx: 1800 }), K(18, { hz: -2600, rz: -1900, hyaw: -20, hy: 2800, hx: 2000, hood: 0.8, amp: 1500 }, 'snap'), K(34, { hz: -2600, rz: -1900, hyaw: 0, hy: 3200 }, 'outQuad')], { amb: 0.2 }),
  clip('defend', 'Defense — hood shield', 'defense', 60, true, [K(0, { hx: -500, hy: 2900, hp: -4, hood: 1.4, jaw: 0.35, amp: 1500, glow: 1.2 }), K(30, { hx: -350, hy: 3050, hood: 1.5 }), K(60, { hx: -500, hy: 2900, hood: 1.4 })]),
  clip('hit', 'Hit reaction — recoil and hiss', 'reaction', 36, false, [K(0, {}), K(3, { hx: -1000, hy: 2700, hp: -10, jaw: 0.9, eyeO: 0.3, shake: 1, hood: 1 }, 'outQuart'), K(12, { hx: -800, jaw: 0.5, shake: 0.4 }), K(36, { ...J0 }, 'inOutCubic')], { amb: 0.1 }),
  clip('injured', 'Injured — drooping, venom guttering', 'reaction', 120, true, [K(0, { hx: 1800, hy: 1900, hp: 38, hood: 0, glow: 0.4, eyeO: 0.55, amp: 700, jaw: 0.15 }), K(60, { hy: 1800, hp: 42, glow: 0.3, amp: 800 }), K(120, { hx: 1800, hy: 1900, hp: 38, glow: 0.4, amp: 700 })]),
  clip('oceanic_eruption', 'Signature — oceanic eruption', 'signature', 110, false, [
    K(0, {}), K(22, { hx: -300, hy: 6000, hp: -6, jaw: 1, hood: 1.3, glow: 1.5 }, 'outCubic'), K(40, { hx: 3200, hy: 500, hp: 70, jaw: 0.6, hood: 1.1, shake: 1 }, 'snap'),
    K(70, { hx: 3300, hy: 600, hp: 62, shake: 0.5 }, 'linear'), K(110, { ...J0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 40, kind: 'impact', socket: 'eruptionPoint', note: 'seas burst through the ground' }], amb: 0.05 }),
  clip('venom_storm', 'Signature — venom storm', 'signature', 120, false, [
    K(0, {}), K(24, { hx: -700, hy: 5300, hp: -22, jaw: 1, hood: 1.4, glow: 1.5 }, 'outCubic'), K(40, { hx: 800, hy: 5000, hp: 20, jaw: 1, hood: 1.4 }, 'snap'), K(86, { hx: 500, hy: 5100, hp: 6, jaw: 0.8, hood: 1.5, glow: 1.8 }, 'linear'), K(120, { ...J0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 40, kind: 'effect', socket: 'venomSpit', note: 'venom launched' }], amb: 0.05 }),
  clip('constrict', 'Signature — gigantic constriction', 'signature', 130, false, [
    K(0, { hx: 1200, hy: 1600, hp: 15 }), K(34, { coil: 0.6, hx: 1500, hy: 2400, hp: 30, jaw: 0.4, hood: 0.8 }, 'inOutCubic'), K(70, { coil: 1, hx: 1500, hy: 2200, hp: 28, jaw: 0.3, shake: 0.6, glow: 1.5 }, 'inOutCubic'), K(100, { coil: 1, shake: 0.8, jaw: 0.5, hood: 1.3 }, 'linear'), K(130, { coil: 0.2, hy: 2600 }, 'inOutCubic'),
  ], { amb: 0.05 }),
  clip('victory', 'Victory — world-shaking roar', 'emote', 100, true, [K(0, { hy: 5600, hx: -200, hp: -14, jaw: 1, hood: 1.5, glow: 1.8 }), K(25, { jaw: 0.3, hy: 5800 }), K(50, { jaw: 1, hy: 5600 }), K(75, { jaw: 0.35, hy: 5800 }), K(100, { jaw: 1, hy: 5600 })], { amb: 0.2 }),
  clip('retreat', 'Retreat — submerge and withdraw', 'emote', 80, false, [K(0, { hy: 3000 }), K(20, { hy: 2000, hx: 600, hp: 10, hood: 0.2 }), K(70, { hy: 700, rx: -2500, sink: 800, hx: 800, hp: 4, amp: 900, gv: -20 }, 'inOutCubic'), K(80, { hy: 600, rx: -3300, sink: 1500, gv: -20 })], { amb: 0.1, cyc: -1 }),
  clip('defeat', 'Defeat — collapse into the tide', 'emote', 90, false, [K(0, {}), K(30, { hy: 1500, hp: 48, hood: 0.2, glow: 0.4, jaw: 0.4 }), K(70, { hx: 2100, hy: 450, hp: 72, hood: 0, glow: 0.05, eyeO: 0, amp: 300, jaw: 0.2 }, 'inCubic'), K(90, { hy: 430, glow: 0 })], { amb: 0 }),
].map((c) => [c.id, c]));

export const SERPENT_ABILITIES: AbilityDef[] = [
  { id: 'oceanic-eruption', name: 'Oceanic Eruption', clip: 'oceanic_eruption', duration: 110, lore: 'proposed', summary: 'The head crashes down and ocean geysers tear upward through the land in a rolling line.' },
  { id: 'venom-storm', name: 'Venom Storm', clip: 'venom_storm', duration: 120, lore: 'proposed', summary: 'Venom globs are spat skyward and fall as a corrosive green downpour.' },
  { id: 'gigantic-constriction', name: 'Gigantic Constriction', clip: 'constrict', duration: 130, lore: 'proposed', summary: 'The serpent winds in tightening coils around a tower-sized target and squeezes until it cracks.' },
];

export const SM = {
  scale: mat('sscale', '#0f2a27', { shade: '#061214', light: '#1f5a4e', outline: '#020a0c', rim: '#7fe8d0', deep: '#030c0e' }),
  band: mat('sband', '#6b5130', { shade: '#2e2012', light: '#c19a58', outline: '#0a0604', rim: '#ffd78a', deep: '#120b06' }),
  belly: mat('sbelly', '#b7a46c', { shade: '#5d4c2c', light: '#f0e0a8', outline: '#1c1408', rim: '#fff0b0' }),
  ridge: mat('sridge', '#0a1a1c', { shade: '#030a0c', light: '#1c4a48', outline: '#010506', rim: '#6fe8c8' }),
  rune: mat('srune', '#79ffd0', { shade: '#2fa88a', light: '#d8fff0', outline: '#052018', rim: '#ffffff' }),
  bone: mat('sbone', '#d8ceb0', { shade: '#7e7058', light: '#fff6dc', outline: '#1e1608' }),
  horn: mat('shorn', '#3b2d22', { shade: '#170f0a', light: '#8a6a48', outline: '#060302' }),
  mouth: mat('smouth', '#7a1224', { shade: '#3a0612', light: '#c8344c', outline: '#14020a' }),
};
interface Ex { eyeO: number; slant: number; jaw: number; hood: number; glow: number; eye: string; hp: number }
export const SERPENT_EXPR: Record<string, Ex> = {
  neutral: { eyeO: 1, slant: 0.3, jaw: 0, hood: 0, glow: 1, eye: '#e6ff3a', hp: 0 },
  angry: { eyeO: 0.75, slant: 1, jaw: 0.35, hood: 0.5, glow: 1.5, eye: '#ffb02e', hp: 4 },
  fearful: { eyeO: 1.4, slant: -0.6, jaw: 0.2, hood: -0.2, glow: 0.8, eye: '#cfff8a', hp: -4 },
  confident: { eyeO: 0.7, slant: 0.5, jaw: 0.08, hood: 0.3, glow: 1.2, eye: '#d6ff2e', hp: -6 },
  surprised: { eyeO: 1.5, slant: -0.1, jaw: 0.4, hood: 0.6, glow: 1.3, eye: '#f4ff7a', hp: -4 },
  exhausted: { eyeO: 0.35, slant: -0.4, jaw: 0.2, hood: -0.3, glow: 0.45, eye: '#9ab02a', hp: 10 },
  injured: { eyeO: 0.55, slant: -0.1, jaw: 0.3, hood: -0.2, glow: 0.6, eye: '#c8d030', hp: 8 },
  ancient: { eyeO: 0.6, slant: 0.7, jaw: 0.06, hood: 0.8, glow: 1.9, eye: '#8dffb0', hp: -2 },
};

const PILLAR = v3(2900, 0, 0);
const tmp = (n: number) => Math.round(n);
void tmp;

export function renderSerpent(p: ResolvedProps): RenderOutput {
  const ctx = makeCtx(p, 14);
  const view = ctx.view, P = (v: V3) => proj(v, view);
  const ex = SERPENT_EXPR[p.expression];
  const pose: Pose = { ...SERPENT_CLIPS[p.clip].pose(p.t) };
  const fr = p.frame, dmg = p.damage;
  pose.hy -= dmg * 500; pose.hp += dmg * 10 + ex.hp; pose.glow *= 1 - dmg * 0.4;
  const shk = pose.shake ? Math.sin(fr * 2.3) * 55 * pose.shake : 0;
  const hood = clamp(pose.hood + ex.hood, 0, 1.6);
  // ---------- centerline (head → tail)
  const N = 74, NN = 20;
  const H = v3(pose.rx + pose.hx + shk, pose.hy, pose.hz + pose.rz);
  const span = 900 + pose.hy * 0.35;
  const B = v3(H.x - span, R0, pose.hz * 0.4 + pose.rz);
  const P1 = add(B, v3(span * 0.9, 0, 0)), P2 = sub(H, v3(span * 0.3, (pose.hy - R0) * 0.5, 0));
  const pts: V3[] = [];
  for (let i = 0; i < NN; i++) {
    const t = i / NN, u = 1 - t;
    const q = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
    pts.unshift(v3(q(B.x, P1.x, P2.x, H.x), q(B.y, P1.y, P2.y, H.y), q(B.z, P1.z, P2.z, H.z)));
  }
  pts.unshift(H);
  // pts[0]=head .. pts[NN]≈base; (after unshift order is head→base)
  const baseIdx = pts.length;
  const total = (N - baseIdx) * 150;
  for (let k = 1; k <= N - baseIdx; k++) {
    const s = k * 150, f = s / total;
    const env = smooth(0, 900, s) * (0.7 + 0.3 * f);
    const wph = (s / 5200) * TAU - (pose.ph ?? 0);
    let z = B.z * (1 - smooth(0, 3000, s)) + pose.amp * env * Math.sin(wph);
    z += pose.tail * 3600 * smooth(total * 0.45, total, s);
    const x = B.x - s * Math.cos(Math.abs(pose.tail) * 0.15 * smooth(total * 0.45, total, s));
    pts.push(v3(x, R0 + 60 * Math.max(0, Math.cos(wph)) * env, z));
  }
  const radius = (i: number) => {
    const f = Math.max(0, (i - NN) / (N - NN));
    const neck = 0.6 + 0.4 * smooth(0, NN + 2, i);
    return R0 * neck * (1 + pose.breath * 0.025) * lerp(1, 0.07, Math.pow(smooth(0.3, 1, f), 1.15));
  };
  // coil (constriction): blend the leading section onto a helix around the pillar
  if (pose.coil > 0.001) {
    const turns = 1.9, nh = 54;
    const Rh = 260 + R0 * 0.95;
    for (let i = 0; i < N; i++) {
      const u = i / nh;
      const ph0 = Math.PI * 1.2;
      const ang = ph0 + u * turns * TAU;
      const yTop = 1850;
      const hel = v3(PILLAR.x + pose.rx + Math.cos(ang) * Rh, radius(i) + (yTop - 200) * Math.max(0, 1 - u) ** 0.9, PILLAR.z + Math.sin(ang) * Rh);
      const w = pose.coil * (1 - smooth(nh - 12, nh + 8, i));
      pts[i] = add(mul(pts[i], 1 - w), mul(hel, w));
    }
  }
  for (let i = 0; i < N; i++) pts[i] = v3(pts[i].x, pts[i].y + radius(i) - R0 - pose.sink, pts[i].z);
  pts[0] = v3(pts[0].x, pts[0].y, pts[0].z);
  const rings = ringsAlong(pts, (i) => radius(i) * 0.96, (i) => radius(i), v3(0, 1, 0), 'transport');
  const SIDES = 10;
  const body = mesh(rings, ctx, {
    mat: SM.scale, sides: SIDES, sort: true, ow: 22, edge: { color: '#020c0e', w: 9, a: 0.5 },
    faceMat: (i, j) => {
      if (j >= 4 && j <= 6) return SM.belly;
      if (j === 0 || j === SIDES - 1) return hash(i * 5) < 0.5 ? SM.ridge : SM.scale;
      if (i % 9 === 0) return SM.band;
      if (hash(i * 13 + j * 7) < 0.035) return SM.rune;
      return null;
    },
  });
  const parts: Part[] = [];
  const hd = P(H).d;
  parts.push({ d: hd - 800, el: body.el });
  // dorsal spikes
  const sp: string[] = [];
  for (let i = 3; i < 52; i += 2) {
    const r = rings[i], r2 = rings[i + 1];
    const len = radius(i) * (0.55 + 0.25 * Math.sin(i)) * (i < 16 ? 0.6 : 1);
    const b0 = add(r.c, mul(r.u, r.ru * 0.98)), b1 = add(r2.c, mul(r2.u, r2.ru * 0.98));
    const tip = add(add(b0, mul(r.u, len)), mul(norm(sub(r2.c, r.c)), len * 0.5));
    if (projVec(r.u, view).y < -0.1 && projVec(r.u, view).z < 0) continue;
    sp.push(pathOf([P(b0), P(tip), P(b1)], true));
  }
  parts.push({ d: hd - 790, el: <path d={sp.join('')} fill="#0b2420" stroke="#020a0c" strokeWidth={16} strokeLinejoin="round" /> });

  // ---------- head
  const hf = { yaw: pose.hyaw, pitch: pose.hp };
  const HL = (x: number, y: number, z: number) => add(H, euler(v3(x, y, z), hf.yaw, hf.pitch, 0));
  const HN = (x: number, y: number, z: number) => projVec(euler(norm(v3(x, y, z)), hf.yaw, hf.pitch, 0), view);
  const hUp = euler(v3(0, 1, 0), hf.yaw, hf.pitch, 0);
  const prof = (a: number[], i: number, n: number) => { const x = (i / (n - 1)) * (a.length - 1), k = Math.min(a.length - 2, Math.floor(x)); return lerp(a[k], a[k + 1], x - k); };
  const sx = [-700, -200, 400, 1100, 1700, 2150], sy = [0, 60, 40, -40, -100, -120];
  const skullPts = sx.map((x, i) => HL(x, sy[i], 0));
  const skRU = [430, 560, 540, 430, 300, 190], skRV = [520, 700, 700, 560, 380, 240];
  const skRings = ringsAlong(skullPts, (i, n) => prof(skRU, i, n), (i, n) => prof(skRV, i, n), hUp);
  const skull = mesh(skRings, ctx, { mat: SM.scale, sides: 12, capEnd: true, capStart: true, ow: 20, edge: { color: '#020c0e', w: 8, a: 0.45 }, faceMat: (i, j) => (j === 0 || j === 11 ? SM.ridge : j >= 5 && j <= 7 ? SM.belly : hash(i * 3 + j) < 0.05 ? SM.rune : null) });
  const jawA = clamp(pose.jaw + ex.jaw, 0, 1.2) * 38;
  const hinge = v3(-100, -380, 0);
  const J = (x: number, y: number, z: number) => {
    const r = sub(v3(x, y, z), hinge), c = Math.cos(jawA * Math.PI / 180), s = Math.sin(jawA * Math.PI / 180);
    return HL(hinge.x + r.x * c + r.y * s, hinge.y - r.x * s + r.y * c, hinge.z + r.z);
  };
  const jRU = [190, 200, 170, 130, 90], jRV = [420, 430, 340, 230, 150];
  const jx = [-100, 500, 1100, 1700, 2050];
  const jawPts = jx.map((x) => J(x, -380 - (x + 100) * 0.04, 0));
  const jawUp = euler(v3(0, 1, 0), hf.yaw, hf.pitch - jawA, 0);
  const jRings = ringsAlong(jawPts, (i, n) => prof(jRU, i, n), (i, n) => prof(jRV, i, n), jawUp);
  const jaw = mesh(jRings, ctx, { mat: SM.scale, sides: 10, capEnd: true, capStart: true, ow: 20, faceMat: (_i, j) => (j >= 4 && j <= 6 ? SM.belly : null) });
  parts.push({ d: hd - 30, el: jaw.el });
  parts.push({ d: hd, el: skull.el });
  // mouth interior + tongue
  if (jawA > 4) {
    const mp = [HL(2050, -300, 0), HL(100, -330, 0), J(100, -250, 0), J(1950, -450, 0)].map(P);
    const tg = [J(200, -330, 0), J(900, -380 + Math.sin(fr * 0.3) * 60, 0), J(1700, -420, 0), J(2400, -380 + Math.sin(fr * 0.5) * 90, 80 * Math.sin(fr * 0.4))];
    const tt = tube(tg, [110, 90, 70, 20], SM.mouth, ctx, { ow: 12 });
    parts.push({ d: hd - 500, el: <g><path d={pathOf(mp, true)} fill="#4a0a18" stroke="#14020a" strokeWidth={14} />{tt.el}</g> });
  }
  // fangs, brow, horns
  const fang = (s: number) => tube([HL(1450, -280, s * 320), HL(1560, -620, s * 340), HL(1640, -1000 - jawA * 8, s * 350)], [110, 70, 8], SM.bone, ctx, { ow: 10, sub: 3 });
  const fl = fang(1), fr_ = fang(-1);
  parts.push({ d: hd + 20, el: <g>{fl.el}{fr_.el}</g> });
  const venomOn = p.abilityT !== null && p.ability?.id === 'venom-storm';
  if (jawA > 8 || venomOn) {
    const dr: React.ReactNode[] = [];
    for (let s of [1, -1]) for (let k = 0; k < 3; k++) {
      const tip = P(HL(1640, -1000 - jawA * 8, s * 350));
      const dy = ((fr * 3 + k * 40 + (s > 0 ? 0 : 20)) % 160);
      dr.push(<ellipse key={`${s}${k}`} cx={tip.x} cy={tip.y + dy * 2.4} rx={14} ry={34} fill="#9dff3a" opacity={0.85 * (1 - dy / 160)} />);
    }
    parts.push({ d: hd + 25, el: <g>{dr}</g> });
  }
  const brow = [1, -1].map((s) => tube([HL(600, 480, s * 700), HL(1100, 520, s * 600), HL(1650, 330, s * 420)], [130, 150, 90], SM.band, ctx, { ow: 14, sub: 3 }));
  parts.push({ d: hd + 30, el: <g>{brow[0].el}{brow[1].el}</g> });
  for (const s of [1, -1]) {
    [[-200, 450, 430, -900, 820, 620, -1700, 700, 700, 150], [-350, 250, 600, -1200, 380, 1000, -2100, 300, 1250, 130], [-500, 50, 640, -1300, -120, 1000, -2100, -520, 1200, 110]].forEach((h, k) => {
      const hp = [HL(h[0], h[1], s * h[2]), HL(h[3], h[4], s * h[5]), HL(h[6], h[7], s * h[8])];
      const t = tube(hp, [h[9] * 1.1, h[9] * 0.7, 15], SM.horn, ctx, { ow: 14, sub: 3 });
      parts.push({ d: P(hp[1]).d, el: t.el });
      void k;
    });
  }
  // frill / hood
  {
    const mem: V3[] = [], tips: V3[] = [];
    for (const s of [1, -1]) {
      const sps: V3[] = [];
      for (let k = 0; k < 6; k++) {
        const base = HL(-450 - k * 70, 220 - k * 150, s * 520);
        const L = (1100 + k * 120) * (0.55 + hood * 0.5);
        const dir = euler(norm(v3(-0.55 - hood * 0.25, 0.35 - k * 0.12, s * (0.7 + hood * 0.8))), hf.yaw, hf.pitch, 0);
        const tip = madd(base, dir, L);
        sps.push(tip);
        const t = tube([base, madd(base, dir, L * 0.5), tip], [70, 50, 8], SM.band, ctx, { ow: 12 });
        parts.push({ d: P(tip).d - 5, el: t.el });
      }
      mem.push(...sps);
      tips.push(...sps);
      const poly = [HL(-450, 220, s * 520), ...sps, HL(-870, -520, s * 520)].map(P);
      parts.push({ d: P(sps[2]).d - 8, el: <path d={pathOf(poly, true)} fill="#14574c" fillOpacity={0.88} stroke="#041412" strokeWidth={16} strokeLinejoin="round" /> });
    }
  }
  // eyes + nostrils
  const ov: React.ReactNode[] = [];
  const cen = P(HL(1100, 0, 0));
  for (const s of [1, -1] as const) {
    const f = HN(0.6, 0.15, s * 0.8).z;
    if (f < 0.06) continue;
    const q = P(HL(1150, 230, s * 560));
    const inward = Math.sign(cen.x - q.x) || 1;
    const rx = 190 * Math.max(0.3, f), ry = Math.max(30, 130 * pose.eyeO * ex.eyeO);
    const ang = inward * ex.slant * 20;
    const gl = ex.glow * pose.glow * p.lighting.glow;
    ov.push(<g key={s} transform={`translate(${n1(q.x)} ${n1(q.y)}) rotate(${ang})`}>
      <Glow id={`${ctx.uid}se${s}`} x={0} y={0} r={620 * gl * f} color={ex.eye} a={0.5} />
      <ellipse rx={rx + 20} ry={ry + 20} fill="#020a0c" />
      <ellipse rx={rx} ry={ry} fill={ex.eye} />
      <ellipse rx={rx * 0.16} ry={ry * 0.95} fill="#020a0c" />
      <circle cx={-rx * 0.35} cy={-ry * 0.35} r={26} fill="#fff" opacity={0.9} />
    </g>);
    const nq = P(HL(2080, 50, s * 150));
    if (HN(1, 0, 0).z > 0.1) ov.push(<ellipse key={'n' + s} cx={nq.x} cy={nq.y} rx={26} ry={44} fill="#020a0c" />);
  }
  parts.push({ d: hd + 200, el: <g>{ov}</g> });
  if (dmg > 0.2) {
    const w = P(HL(300, 380, 600));
    parts.push({ d: hd + 190, el: <path d={`M${n1(w.x)} ${n1(w.y)}l120 160l-40 120l140 140`} stroke="#9dff3a" strokeWidth={26} fill="none" opacity={dmg} strokeLinecap="round" /> });
  }

  // ---------- abilities
  const at = p.abilityT, aid = p.ability?.id;
  const back: React.ReactNode[] = [], front: React.ReactNode[] = [];
  const g = p.lighting.glow;
  if (at !== null && aid === 'oceanic-eruption') {
    const hit = P(v3(H.x + 400, 0, 0));
    for (let c = 0; c < 6; c++) {
      const st = 40 + c * 5, a = at - st;
      if (a < 0 || a > 60) continue;
      const base = P(v3(H.x - 800 + c * 1700, 0, (c % 2 ? 1 : -1) * 700 * (c / 5)));
      const rise = ease.outCubic(clamp(a / 14)) * (1 - ease.inQuad(clamp((a - 24) / 36)));
      const h = (4200 + hash(c * 7) * 2600) * rise * view.cp, w = 640 + c * 40;
      const L: string[] = [], R: string[] = [];
      for (let k = 0; k <= 14; k++) {
        const f = k / 14, y = base.y - h * f;
        const hw = w * (0.55 + 0.5 * Math.sin(Math.min(1, f * 1.1) * 2.2) * (1 - f * 0.5) + (1 - f) * 0.1) * (0.4 + 0.6 * clamp(rise * 1.5));
        const wob = Math.sin(f * 9 + a * 0.5 + c) * 55;
        L.push(`${n1(base.x - hw + wob)} ${n1(y)}`); R.push(`${n1(base.x + hw + wob)} ${n1(y)}`);
      }
      const poly = 'M' + L.join('L') + 'L' + R.reverse().join('L') + 'Z';
      const top = base.y - h;
      front.push(<g key={'g' + c}>
        <path d={poly} fill="#1b6f8c" stroke="#073a4a" strokeWidth={30} strokeLinejoin="round" opacity={0.95} />
        <path d={poly} fill="#3fb6d0" opacity={0.55} transform={`translate(${-w * 0.12} 0) scale(0.78 1)`} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        <ellipse cx={base.x} cy={top} rx={w * 0.75} ry={w * 0.28} fill="#e6fdff" opacity={0.92} />
        {Particles(ctx, { origin: v3(H.x - 800 + c * 1700, h * 0.8, 0), count: 36, seed: 40 + c, t: a, spawn: 20, life: 34, speed: 70, spread: 1.2, dir: v3(0, 1, 0), size: 70, color: '#bff4ff', color2: '#ffffff', grav: -2.2, a: 0.9 * clamp(rise * 2) })}
      </g>);
      front.push(Shock(ctx, { center: v3(H.x - 800 + c * 1700, 5, 0), t: a, dur: 30, maxR: 2600, color: '#9fe8ff', width: 60 }));
    }
    const fl = flash(at, 40, 6);
    if (fl > 0) front.push(<Glow key="fl" id={`${ctx.uid}ef`} x={hit.x} y={hit.y} r={3500} color="#9fe8ff" a={0.4 * fl} />);
  }
  if (at !== null && aid === 'venom-storm') {
    const mouth = HL(2000, -420, 0);
    const mq = P(mouth);
    // spat globs
    for (let k = 0; k < 7; k++) {
      const a = at - 40 - k * 3;
      if (a < 0 || a > 60) continue;
      const vx = 70 + k * 6, vy = 150 + hash(k) * 40;
      const pos = v3(mouth.x + vx * a, mouth.y + vy * a - 0.5 * 2.4 * a * a * 0.9, (k - 3) * 140);
      const q = P(pos);
      front.push(<g key={'gl' + k}><Glow id={`${ctx.uid}vg${k}`} x={q.x} y={q.y} r={420} color="#6dff2a" a={0.6 * g} /><circle cx={q.x} cy={q.y} r={150} fill="#c4ff6a" stroke="#2c7a10" strokeWidth={26} /></g>);
    }
    const rain = clamp((at - 56) / 12) * (1 - smooth(104, 120, at));
    if (rain > 0) {
      front.push(<g key="rain">
        {Particles(ctx, { origin: v3(H.x + 3500, 5200, 0), count: 150, seed: 77, t: at - 56, spawn: 50, life: 30, speed: 0, spread: 0, size: 60, color: '#8dff3a', color2: '#d8ff9a', grav: -9, streak: 3, a: 0.85 * rain, dir: v3(0, -1, 0) })}
        {Particles(ctx, { origin: v3(H.x + 3500, 5200, 0), count: 150, seed: 78, t: at - 56, spawn: 50, life: 30, speed: 900, spread: 1, size: 50, color: '#6dff2a', grav: -8, streak: 2.2, a: 0.7 * rain, dir: v3(0, -0.2, 0), cone: 4 })}
      </g>);
      for (let k = 0; k < 4; k++) { const c0 = P(v3(H.x + 1800 + k * 1700, 300 + 100 * Math.sin(at * 0.1 + k), (k - 1.5) * 500)); back.push(<Glow key={'tx' + k} id={`${ctx.uid}tx${k}`} x={c0.x} y={c0.y} r={1500} color="#4fe01c" inner="#b9ff80" a={0.28 * rain * g} />); }
      front.push(Shock(ctx, { center: v3(H.x + 3500, 5, 0), t: (at - 60) % 24, dur: 24, maxR: 4200, color: '#7dff2a', width: 50 }));
    }
    void mq;
  }
  if (at !== null && aid === 'gigantic-constriction') {
    const squeeze = pose.coil * (0.5 + 0.5 * Math.sin(at * 0.35)) * smooth(60, 100, at);
    const pb = P(v3(PILLAR.x + pose.rx, 0, 0));
    const pt = P(v3(PILLAR.x + pose.rx, 1700, 0));
    const wpx = (260 - squeeze * 30) * Math.max(0.2, Math.abs(view.ca) * 0.2 + 0.8);
    const crack = smooth(70, 110, at);
    back.push(<g key="pillar">
      <rect x={pb.x - wpx} y={pt.y} width={wpx * 2} height={pb.y - pt.y} fill="#8a96b8" fillOpacity={0.3} stroke="#c8d6ff" strokeWidth={24} strokeOpacity={0.6} />
      {[0.2, 0.45, 0.7, 0.9].map((f, i) => <line key={i} x1={pb.x - wpx} x2={pb.x + wpx} y1={pb.y - (pb.y - pt.y) * f} y2={pb.y - (pb.y - pt.y) * f} stroke="#9bb4ff" strokeWidth={14} opacity={0.6} strokeDasharray="60 40" />)}
      {crack > 0 && <path d={`M${pb.x} ${pt.y + 200}l${-90 * crack} 260l140 200l${-100 * crack} 300`} stroke="#ff8a5a" strokeWidth={24} fill="none" opacity={crack} />}
    </g>);
    if (squeeze > 0.1) front.push(<g key="dust">{Particles(ctx, { origin: v3(PILLAR.x + pose.rx, 700, 0), count: 50, seed: 8, t: at, spawn: 130, life: 26, speed: 70, spread: 1.6, dir: v3(0, 0.3, 0), size: 60, color: '#bda98a', color2: '#ffd9a8', grav: -2.5, a: 0.8 * squeeze, cone: 2 })}{Shock(ctx, { center: v3(PILLAR.x + pose.rx, 10, 0), t: (at * 1.3) % 30, dur: 30, maxR: 1900 * squeeze + 400, color: '#ff9a6a', width: 40 })}</g>);
  }

  // sockets/rig
  const sk: Socket[] = [];
  const sa = (id: string, kind: Socket['kind'], v: V3) => { const q = P(v); sk.push({ id, kind, x: q.x, y: q.y, depth: q.d }); };
  sa('groundAnchor', 'ground', v3(0, 0, 0)); sa('head', 'body', H); sa('jawTip', 'weapon-contact', J(2050, -420, 0)); sa('fangL', 'weapon-contact', HL(1640, -1000, 350)); sa('fangR', 'weapon-contact', HL(1640, -1000, -350));
  sa('eyeL', 'effect', HL(1150, 230, 560)); sa('eyeR', 'effect', HL(1150, 230, -560)); sa('venomSpit', 'effect', HL(2000, -420, 0));
  sa('tailTip', 'weapon-contact', pts[N - 1]); sa('eruptionPoint', 'effect', v3(H.x + 400, 0, 0)); sa('coilCenter', 'effect', add(PILLAR, v3(pose.rx, 800, 0)));
  const rigPts = pts.filter((_, i) => i % 4 === 0);
  const rig = { bones: rigPts.slice(1).map((v, i) => { const a = P(rigPts[i]), b = P(v); return [a.x, a.y, b.x, b.y] as [number, number, number, number]; }), joints: rigPts.map((v) => { const q = P(v); return [q.x, q.y] as [number, number]; }) };
  const clipId = `${ctx.uid}sink`;
  return {
    node: (
      <g opacity={pose.ghost}>
        {pose.sink > 1 && <defs><clipPath id={clipId}><rect x={-200000} y={-200000} width={400000} height={200000 + 60} /></clipPath></defs>}
        <g>{back}</g>
        <g clipPath={pose.sink > 1 ? `url(#${clipId})` : undefined}><Layered parts={parts} /></g>
        <g>{front}</g>
      </g>
    ),
    sockets: sk, rig, ground: { rx: 0.1, ry: 0.01 },
  };
}
