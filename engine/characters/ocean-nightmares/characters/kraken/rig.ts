// KRAKEN — colossal deep-sea hunter. Specialised tentacle rig (NOT a humanoid skeleton): body root + mantle tilt + eight
// independently driven tentacles, each with an IK target/weight, curl, wave and speed. Clips are procedural functions.
// Pose keys per tentacle i: t{i}x/y/z (IK target), t{i}f (IK weight), t{i}c (curl), t{i}w (wave), t{i}s (speed), t{i}p (pitch).
import { DEG, TAU, clamp, ease, smoothstep } from '../../../../core/math';
import { ClipDef, ClipLib } from '../../motion/clips';
import { massLag, weightSettle } from '../../scale/giant';
import type { AbilityDef } from '../types';
import type { ExprTable } from '../factory';

export type KPose = Record<string, number>;
export const NT = 8;
export const AZ = (i: number) => i * 45 + 22.5;
export const KR = { n: 14, len: 600, rootR: 74, rootY: -250, bodyY: -330 };
export const GIANT_LAG = massLag(24);

type TO = { x?: number; y?: number; z?: number; f?: number; c?: number; w?: number; s?: number; p?: number };
const T = (i: number, o: TO): KPose => Object.fromEntries(Object.entries(o).map(([k, v]) => [`t${i}${k}`, v as number]));
const all = (fn: (i: number) => TO): KPose => { let r: KPose = {}; for (let i = 0; i < NT; i++) r = { ...r, ...T(i, fn(i)) }; return r; };
const ring = (i: number, R: number, y = 0, ph = 0): TO => ({ x: Math.cos((AZ(i) + ph) * DEG) * R, z: Math.sin((AZ(i) + ph) * DEG) * R, y });
const front = (i: number) => Math.sin(AZ(i) * DEG) > 0.3;
const sin = Math.sin, cos = Math.cos;

export const BASE: KPose = {
  by: 0, bx: 0, bz: 0, tilt: 0, roll: 0, bya: 0, breathe: 0, sq: 0, eyes: 1, brow: 0, pupil: 0.5, jaw: 0, glow: 0.45, look: 0, ink: 0, smile: 0, mouth: 0,
  ...all((i) => ({ ...ring(i, front(i) ? 330 : 380), f: 1, c: 24, w: 10, s: 1, p: 100 })),
};
const mk = (id: string, label: string, category: ClipDef<KPose>['category'], frames: number, loop: boolean, contacts: Record<string, number>, pose: (t: number) => KPose): ClipDef<KPose> => ({ id, label, category, frames, loop, contacts, pose });
/** Heavy bodies lag: sample targets slightly in the past for tips (secondary motion) */
const P = (o: KPose): KPose => ({ ...BASE, ...o });
const writhe = (t: number, frames: number, amp: number) => all((i) => { const p = (t / frames) * TAU; return { ...ring(i, front(i) ? 330 : 380, 0, sin(p + i * 1.3) * 5), x: cos(AZ(i) * DEG) * (front(i) ? 330 : 380) + sin(p * 1 + i * 2.1) * amp, z: sin(AZ(i) * DEG) * (front(i) ? 330 : 380) + cos(p + i * 1.7) * amp, f: 1, w: 12, c: 24 }; });
const prog = (t: number, a: number, b: number, e = ease.inOutCubic) => e(clamp((t - a) / (b - a)));
const lerpv = (a: number, b: number, k: number) => a + (b - a) * k;

const clips: ClipDef<KPose>[] = [
  mk('idle', 'Idle — slow tentacle writhe', 'idle', 180, true, {}, (t) => { const p = (t / 180) * TAU; return P({ ...writhe(t, 180, 26), by: sin(p) * 8, breathe: 0.5 + 0.5 * sin(p * 2), tilt: sin(p) * 2, bya: sin(p * 0.5) * 6, look: sin(p * 0.5) * 0.5, glow: 0.45 + 0.15 * sin(p * 2) }); }),
  mk('breathe', 'Breathing — siphon pulse', 'idle', 120, true, {}, (t) => { const p = (t / 120) * TAU, b = Math.max(0, sin(p)); return P({ ...writhe(t, 120, 12), by: -b * 14, breathe: b, sq: b * 0.5, glow: 0.3 + 0.5 * b, eyes: 0.9, jaw: b * 0.12, ink: 0 }); }),
  mk('crawl', 'Crawl — alternating tentacle gait', 'locomotion', 72, true, { stepA: 0, stepB: 36 }, (t) => { const u = t / 72; return P({
    ...all((i) => { const ph = (u + (i % 2 ? 0.5 : 0) + i * 0.025) % 1, stance = 0.6; const R = front(i) ? 340 : 390;
      let zz = 0, y = 0; const sw = 150;
      if (ph < stance) zz = sw * (1 - 2 * (ph / stance)); else { const s = (ph - stance) / (1 - stance); zz = sw * (-1 + 2 * ease.inOutQuad(s)); y = -Math.sin(Math.PI * s) * 150; }
      return { x: cos(AZ(i) * DEG) * R, z: sin(AZ(i) * DEG) * R + zz, y, f: 1, w: 10, c: 24 }; }),
    by: -Math.abs(sin(u * TAU * 2)) * 18, tilt: 6 + sin(u * TAU * 2) * 2, bya: sin(u * TAU) * 4, breathe: 0.5 + 0.5 * sin(u * TAU * 2), look: 0 }); }),
  mk('surge', 'Surge — jet propulsion', 'locomotion', 40, true, { pulse: 0 }, (t) => { const u = t / 40, k = Math.pow(Math.max(0, cos(u * TAU)), 2); return P({
    ...all((i) => ({ x: cos(AZ(i) * DEG) * (120 + 60 * k), y: -330 + (i - 3.5) * 36 - k * 40, z: -560 - 90 * k, f: 0.75, w: 18, c: 10, s: 1.6, p: 130 })),
    tilt: -34, by: -150 + k * 28, bz: 0, sq: k, breathe: k, ink: 0, glow: 0.4 + 0.5 * k, eyes: 0.8, brow: -0.5 }); }),
  mk('turn', 'Turn — scuttling pivot', 'locomotion', 54, false, { pivot: 20 }, (t) => { const k = prog(t, 4, 50); return P({ ...writhe(t, 54, 40), bya: 180 * k, by: -sin(k * Math.PI) * 28, look: sin(k * Math.PI) * -0.8, tilt: sin(k * Math.PI) * 8 }); }),
  mk('alert', 'Alert — rearing up', 'idle', 100, true, {}, (t) => { const p = (t / 100) * TAU; return P({ ...all((i) => ({ ...ring(i, 280), f: 1, w: 8, c: 24 })), by: -150, tilt: -8, eyes: 1.35, pupil: 0.8, look: sin(p) * 0.9, bya: sin(p) * 14, glow: 0.8, brow: 0.2, breathe: 0.5 + 0.4 * sin(p * 3) }); }),
  mk('ready', 'Ready — coiled to strike', 'idle', 110, true, {}, (t) => { const p = (t / 110) * TAU; return P({
    ...all((i) => (i === 1 || i === 2) ? { x: (i === 1 ? 140 : -140) + sin(p + i) * 18, y: -520 + sin(p * 2 + i) * 20, z: 140, f: 0.45, c: 70, w: 18, s: 1.3 } : { ...ring(i, front(i) ? 430 : 470), f: 1, w: 10 }),
    by: -50, tilt: 4, eyes: 1.1, brow: -0.5, jaw: 0.1, glow: 0.7, breathe: 0.5 + 0.3 * sin(p * 2) }); }),
  mk('lash', 'Attack I — tentacle lash', 'attack', 48, false, { anticipation: 12, contact: 22, release: 32 }, (t) => { const a = prog(t, 0, 12), s = prog(t, 12, 22, ease.outQuint), r = prog(t, 30, 48);
    const back = lerpv(0, 1, a) * (1 - s), hit = s * (1 - r);
    return P({ ...all((i) => i === 1 ? { x: lerpv(lerpv(260, 120, back), -20, hit), y: lerpv(lerpv(-20, -560, back), -40, hit), z: lerpv(lerpv(300, -180, back), 700, hit), f: 1, c: lerpv(30, 80, back), w: 8 + 26 * hit, s: 2.2 } : { ...ring(i, front(i) ? 360 : 400), f: 1, w: 8 }),
      by: lerpv(0, -30, back) + hit * 40, bz: hit * 110 - back * 40, tilt: -back * 10 + hit * 12, eyes: 1 + 0.2 * hit, brow: -0.9 * (back + hit), jaw: 0.3 * hit, glow: 0.5 + 0.5 * hit }); }),
  mk('grab', 'Attack II — pincer grab', 'attack', 56, false, { anticipation: 14, contact: 26, release: 36 }, (t) => { const a = prog(t, 0, 14), s = prog(t, 14, 26, ease.outQuint), r = prog(t, 38, 56);
    const spread = a * (1 - s), clamp_ = s * (1 - r);
    return P({ ...all((i) => (i === 1 || i === 2) ? { x: (i === 1 ? 1 : -1) * lerpv(lerpv(330, 520, spread), 30, clamp_), y: lerpv(lerpv(0, -260, spread), -170, clamp_), z: lerpv(lerpv(300, 300, spread), 640, clamp_), f: 1, c: 50 + 40 * clamp_, w: 8 } : { ...ring(i, front(i) ? 350 : 400), f: 1, w: 8 }),
      bz: clamp_ * 90, by: -spread * 40 + clamp_ * 30, tilt: clamp_ * 10, jaw: 0.5 * clamp_ + 0.2 * spread, eyes: 1.1, brow: -0.7 * (spread + clamp_), glow: 0.6 }); }),
  mk('slam', 'Attack III — crushing slam', 'attack', 80, false, { anticipation: 26, contact: 40, release: 54 }, (t) => { const a = prog(t, 0, 26), s = prog(t, 26, 40, ease.inCubic), r = prog(t, 52, 80);
    const up = a * (1 - s), dn = s * (1 - r);
    return P({ ...all((i) => i === 0 || i === 1 || i === 2 || i === 3 ? { x: cos(AZ(i) * DEG) * lerpv(lerpv(330, 130, up), 150, dn), y: lerpv(lerpv(0, -780, up), 0, dn), z: lerpv(lerpv(330, -40, up), 640, dn), f: 1, c: 40, w: 6 + 14 * up, s: 1.1 } : { ...ring(i, 400), f: 1, w: 8 }),
      by: -up * 120 + dn * 60 + weightSettle(t, 40, 26), tilt: -up * 20 + dn * 14, bz: dn * 60, jaw: 0.55 * up, eyes: 1 + 0.35 * up, brow: -0.8 * (up + dn), glow: 0.5 + 0.5 * dn }); }),
  mk('dodge', 'Dodge — sink and jet back', 'defense', 40, false, { launch: 8 }, (t) => { const a = prog(t, 0, 8), b = prog(t, 8, 20, ease.outQuart), r = prog(t, 24, 40);
    return P({ ...all((i) => ({ x: cos(AZ(i) * DEG) * 160, y: -240 - (i % 3) * 50, z: -480 - i * 10, f: 0.7 * (a * (1 - r)), c: 40, w: 14, p: 120 })), bz: -240 * b * (1 - r), by: 90 * a * (1 - r), tilt: -22 * a * (1 - r), sq: b * (1 - r), ink: 0, eyes: 0.8, brow: -0.4 }); }),
  mk('defend', 'Defense — tentacle cage', 'defense', 56, false, { brace: 14, impact: 24 }, (t) => { const a = prog(t, 0, 14, ease.outBack), r = prog(t, 40, 56);
    const k = a * (1 - r);
    return P({ ...all((i) => ({ x: lerpv(cos(AZ(i) * DEG) * 340, cos((AZ(i) * 0.5 + 45) * DEG) * 250, k) * (1), y: lerpv(0, -260 - (i % 3) * 120, k), z: lerpv(sin(AZ(i) * DEG) * 340, 330 + (i % 2) * 50, k), f: 1, c: 40 + 40 * k, w: 6 })), by: 30 * k, tilt: 14 * k, eyes: 0.7, brow: -0.8, jaw: 0, glow: 0.8 * k + 0.3 }); }),
  mk('hit', 'Hit reaction — recoil flail', 'reaction', 34, false, { impact: 4 }, (t) => { const a = prog(t, 0, 5, ease.outQuart), r = prog(t, 10, 34), k = a * (1 - r); const p = t * 0.5;
    return P({ ...all((i) => ({ ...ring(i, 300 + 80 * k * sin(p + i)), f: 1 - 0.5 * k, w: 10 + 40 * k, c: 24 + 30 * k, s: 2.5 })), bz: -90 * k, tilt: -16 * k, by: -20 * k, eyes: 1 - 0.8 * k, brow: 0.9 * k, jaw: 0.6 * k, glow: 0.4 + 0.6 * k }); }),
  mk('injured', 'Injured — sagging, trembling', 'reaction', 100, true, {}, (t) => { const p = (t / 100) * TAU; return P({ ...all((i) => ({ ...ring(i, front(i) ? 280 : 320), f: 1, w: 6, c: 40, s: 0.6 })), by: 80 + sin(p * 3) * 3, tilt: 10, roll: 4, breathe: 0.5 + 0.5 * sin(p * 4), eyes: 0.55 + 0.1 * sin(p * 5), brow: 0.6, jaw: 0.15, glow: 0.12 + 0.1 * Math.max(0, sin(p * 6)), look: -0.4, bx: sin(p * 9) * 2 }); }),
  mk('tentacle_assault', 'Ability — Tentacle Assault', 'ability', 110, false, { anticipation: 16, contact: 38, release: 76 }, (t) => { const lift = prog(t, 0, 16, ease.outCubic), settle = prog(t, 84, 110);
    return P({ ...all((i) => { const o = i === 1 ? 0 : i === 2 ? 1 : i === 0 ? 2 : i === 3 ? 3 : i === 7 ? 4 : i === 4 ? 5 : i === 6 ? 6 : 7; const t0 = 24 + o * 6;
      const wind = prog(t, 6 + o * 3, t0, ease.inOutQuad), hit = prog(t, t0, t0 + 7, ease.outQuint), ret = prog(t, t0 + 12, t0 + 34);
      const w = wind * (1 - hit), h = hit * (1 - ret); const sx = (i - 3.5) * 60;
      return { x: lerpv(lerpv(cos(AZ(i) * DEG) * 380, sx * 0.5 + cos(AZ(i) * DEG) * 160, w), sx, h), y: lerpv(lerpv(0, -620 - o * 20, w), -60 - (o % 3) * 90, h), z: lerpv(lerpv(sin(AZ(i) * DEG) * 380, -120, w), 720, h), f: 1, c: 30 + 60 * w, w: 8 + 26 * h, s: 2 }; }),
      by: -lift * 90 * (1 - settle), tilt: -lift * 14 * (1 - settle), bz: prog(t, 30, 60) * 90 * (1 - settle), eyes: 1.25, brow: -0.9, jaw: 0.5 * lift * (1 - settle), glow: 0.9 }); }),
  mk('whirlpool', 'Ability — Maelstrom', 'ability', 120, false, { anticipation: 24, contact: 40, release: 90 }, (t) => { const up = prog(t, 0, 24, ease.outCubic), spin = prog(t, 20, 100, ease.inOutQuad), rel = prog(t, 96, 120);
    const k = up * (1 - rel); const ang = spin * 540;
    return P({ ...all((i) => { const a = (AZ(i) + ang) * DEG, R = lerpv(360, 640, k * Math.min(1, spin * 3)); return { x: cos(a) * R, z: sin(a) * R * 0.9, y: -30 - 20 * sin(a * 2 + i), f: 1, c: 30, w: 14, s: 1.6 }; }),
      by: -k * 140, tilt: -k * 6, bya: ang * 0.5 * (1 - rel), sq: prog(t, 24, 40) * (1 - prog(t, 40, 56)), breathe: k, eyes: 1.3, brow: -0.7, glow: 0.4 + 0.6 * k, jaw: 0.35 * k }); }),
  mk('ink_jet', 'Ability — Ink Cloud', 'ability', 90, false, { anticipation: 20, contact: 34, release: 50 }, (t) => { const a = prog(t, 0, 20), j = prog(t, 20, 34, ease.outQuart), r = prog(t, 56, 90);
    const ch = a * (1 - j), k = j * (1 - r);
    return P({ ...all((i) => ({ x: lerpv(cos(AZ(i) * DEG) * 330, cos(AZ(i) * DEG) * 90, ch), y: lerpv(0, -300 - i * 8, ch + k), z: lerpv(sin(AZ(i) * DEG) * 330, lerpv(60, -520, k), Math.max(ch, k)), f: Math.max(ch, 0.65 * k) || 0.001, c: 60 * ch, w: 14 * k, p: 120 })),
      sq: ch + 0.5 * k, breathe: ch, by: -ch * 30 - k * 110, tilt: -k * 28, bz: -k * 220, ink: k, eyes: lerpv(1, 0.7, ch), brow: -0.5 * ch, jaw: 0.1, glow: 0.5 + 0.4 * ch }); }),
  mk('victory', 'Victory — thundering roar', 'emote', 110, true, {}, (t) => { const p = (t / 110) * TAU; return P({
    ...all((i) => ({ x: cos(AZ(i) * DEG) * 170 + sin(p * 2 + i) * 40, y: -760 + sin(p * 2 + i * 1.3) * 60, z: sin(AZ(i) * DEG) * 170, f: 0.6, c: 50, w: 22, s: 1.4, p: 140 })),
    by: -110, tilt: -14, jaw: 0.75 + 0.25 * sin(p * 4), eyes: 1.2, brow: -0.6, glow: 0.9, breathe: 0.5 + 0.5 * sin(p * 4) }); }),
  mk('defeat', 'Defeat — sinking into the deep', 'emote', 100, false, { collapse: 40 }, (t) => { const a = prog(t, 0, 40), b = prog(t, 30, 100);
    return P({ ...all((i) => ({ ...ring(i, lerpv(380, 200, a)), y: lerpv(0, 160, b), f: 1 - 0.7 * a, c: 60 + 40 * a, w: 6 * (1 - a), s: 0.5, p: lerpv(100, 40, a) })), by: 60 * a + 420 * b, tilt: 12 * a, roll: 8 * a, eyes: lerpv(0.8, 0.05, a), brow: 0.8 * a, glow: 0.4 * (1 - a), jaw: 0.1 }); }),
];
export const CLIPS: ClipLib<KPose> = Object.fromEntries(clips.map((c) => [c.id, c]));
export const REST = BASE;

export const EXPRESSIONS: ExprTable<KPose> = {
  neutral: {},
  angry: { brow: -0.9, eyes: 0.8, jaw: 0.3, pupil: 0.3, glow: 0.8 },
  fearful: { brow: 0.9, eyes: 1.3, jaw: 0.1, pupil: 0.95, glow: 0.2 },
  confident: { brow: -0.25, eyes: 0.9, jaw: 0.05, pupil: 0.5, glow: 0.6 },
  surprised: { brow: 0.7, eyes: 1.45, jaw: 0.3, pupil: 0.85 },
  exhausted: { brow: 0.4, eyes: 0.45, jaw: 0.1, pupil: 0.55, glow: 0.1 },
  injured: { brow: 0.6, eyes: 0.5, jaw: 0.15, pupil: 0.6, glow: 0.08 },
  hypnotic: { brow: -0.3, eyes: 1.2, pupil: 0.2, glow: 1 },
};

export const ABILITIES: AbilityDef[] = [
  { id: 'tentacle-assault', label: 'Tentacle Assault', clip: 'tentacle_assault', frames: 110, contact: 38, loreStatus: 'proposed', params: { reach: 720 }, description: 'All eight arms rear back and lash forward one after another, each blow slamming a shockwave into the water.' },
  { id: 'maelstrom', label: 'Whirlpool Creation — Maelstrom', clip: 'whirlpool', frames: 120, contact: 40, loreStatus: 'proposed', params: { radius: 640 }, description: 'The Kraken spins its arms in a colossal circle, dragging the sea into a roaring whirlpool around it.' },
  { id: 'ink-cloud', label: 'Ink Cloud — Abyssal Veil', clip: 'ink_jet', frames: 90, contact: 34, loreStatus: 'proposed', params: { radius: 420 }, description: 'The mantle squeezes shut and jets backward, venting a billowing bioluminescent-flecked cloud of ink.' },
];
export const _d = [TAU, smoothstep];
