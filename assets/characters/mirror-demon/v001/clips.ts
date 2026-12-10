// Mirror Demon animation library — glitchy, predatory, asymmetric. Idle/alert use 12-fps "stutter" (the glass skips frames);
// strikes snap between held poses; locomotion is a hovering, almost footless glide.
import { HPose, K, REST, gait, keys } from '../../../../engine/studio/humanoid';
import { Clip } from '../../../../engine/studio/character';
import { noise1 } from '../../../../engine/core/math';

const w2 = Math.PI * 2;
const BASE: Partial<HPose> = { py: -0.05, lean: 6, twist: -10, hipYaw: 6, hp: 8, hy: -6, hr: 5, lfx: 0.12, rfx: -0.1, lfz: 0.12, rfz: 0.14, lhx: 0.3, lhy: -0.92, lhz: 0.2, rhx: 0.3, rhy: -0.55, rhz: 0.15, wp: 14, wy: -4, wr: 90, wOut: 0.4 };
const STALK: Partial<HPose> = { ...BASE, py: -0.2, lean: 18, hp: 14, lfx: 0.34, rfx: -0.26, lfz: 0.2, rfz: 0.22, rhx: 0.5, rhy: -0.3, wp: 6, wy: -6, wOut: 1, lhx: 0.5, lhy: -0.35, lhz: 0.4 };
const mk = (id: string, label: string, dur: number, loop: boolean, pose: (t: number) => HPose, o: Partial<Clip> = {}): Clip => ({ id, label, dur, loop, pose, ...o });
const K0 = (t: number, ks: K[]) => keys(t, ks);
const q12 = (t: number) => Math.floor(t * 12) / 12;
const glitch = (p: HPose, t: number, a: number): HPose => ({ ...p, hy: p.hy + (noise1(t * 40, 2) > 0.55 ? 10 * a : 0), side: p.side + (noise1(t * 33, 6) > 0.6 ? 4 * a : 0), hr: p.hr + (noise1(t * 27, 4) > 0.5 ? 6 * a : 0) });

export const clips: Clip[] = [
  mk('idle', 'Idle — stuttering crouch', 2.4, true, (t) => glitch(K0(q12(t), [[0, { ...BASE }], [1.2, { ...BASE, lean: 9, hp: 12, hy: 6, hr: -6, lhx: 0.34, rhy: -0.6 }, 'sine'], [2.4, { ...BASE }, 'sine']]), t, 1)),
  mk('breathe', 'Ambient — glass hum', 3.0, true, (t) => ({ ...REST, ...BASE, lean: 6 + 1.2 * Math.sin(t * w2 / 3), hr: 5 + 2 * Math.sin(t * w2 / 1.5), wOut: 0.4 + 0.1 * Math.sin(t * w2 / 3), py: -0.05 - 0.005 * Math.sin(t * w2 / 3) }), { tags: ['ambient'] }),
  mk('walk', 'Walk — gliding stalk', 1.3, true, (t) => gait(t / 1.3, { stride: 0.2, lift: 0.06, duty: 0.7, bob: 0.01, arm: 0.12, lean: 12, sway: 3, twist: 0.4, vel: 70, footPitch: 0.4 }, { ...STALK, lhx: 0.3 + 0.1 * Math.sin(t * w2 / 1.3), lhy: -0.8, rhx: 0.5, wOut: 0.4, hr: 4 * Math.sin(t * w2 / 1.3) }), { rootSpeed: 70, contacts: [{ t: 0, id: 'footL' }, { t: 0.65, id: 'footR' }] }),
  mk('run', 'Run — skittering lope', 0.5, true, (t) => gait(t / 0.5, { stride: 0.5, lift: 0.3, duty: 0.34, bob: 0.06, arm: 0.6, lean: 26, sway: 8, twist: 1, run: true, vel: 360, footPitch: 1.3 }, { rhx: 0.5, rhy: -0.2, wp: 4, wy: -2, wOut: 1, lhy: -0.5, hp: 16 }), { rootSpeed: 360, contacts: [{ t: 0.08, id: 'footL' }, { t: 0.33, id: 'footR' }] }),
  mk('turn', 'Turn — glitch-snap about-face', 0.7, false, (t) => K0(t, [[0, STALK], [0.18, { ...STALK, spin: 0, hy: 40, lean: 10 }, 'snap'], [0.26, { ...STALK, spin: 180, hy: 0 }, 'snap'], [0.7, { ...STALK, spin: 180, hr: 8 }, 'out']]), { contacts: [{ t: 0.26, id: 'pivot' }] }),
  mk('alert', 'Alert — head snaps, blades splay', 1.4, false, (t) => glitch(K0(q12(t), [[0, BASE], [0.12, { ...STALK, hy: 34, hr: 18, eyes: 0.4, lhx: 0.55, lhz: 0.6, lhy: -0.2, wOut: 1 }, 'snap'], [0.5, { hy: -30, hr: -14 }, 'snap'], [1.4, { ...STALK, hy: 0, hr: 4 }, 'io']]), t, 1.5), { face: 'angry' }),
  mk('ready', 'Ready stance — predator coil', 0.8, true, (t) => { const b = Math.sin(t * w2 / 0.8); return { ...REST, ...STALK, py: -0.22 + 0.015 * b, lean: 20 + b * 2, hr: 6 * b, lhz: 0.45 + 0.05 * b }; }, { face: 'confident' }),
  mk('slash', 'Basic attack — diagonal rend', 0.9, false, (t) => K0(t, [
    [0, STALK],
    [0.26, { py: -0.26, lean: 10, twist: 52, hipYaw: -30, rhx: -0.1, rhy: 0.3, rhz: 0.5, wp: 70, wy: 20, wr: 90, lfx: 0.2, rfx: -0.38, wOut: 1, hp: 8 }, 'io'],
    [0.4, { py: -0.3, lean: 28, twist: -40, hipYaw: 24, rhx: 0.9, rhy: -0.55, rhz: 0.1, wp: -40, wy: -10, lfx: 0.6, rfx: -0.32, mouth: 0.7, hp: 14 }, 'in'],
    [0.55, { lean: 30, twist: -50, rhx: 0.95, rhy: -0.65, wp: -50 }, 'out'], [0.9, STALK, 'io']]), { contacts: [{ t: 0.4, id: 'hit' }, { t: 0.4, id: 'footL' }], trail: [0.28, 0.6], face: 'angry', tags: ['attack'] }),
  mk('crossrend', 'Secondary attack — double-blade X cut', 1.1, false, (t) => K0(t, [
    [0, STALK],
    [0.3, { py: -0.2, lean: 8, twist: 0, lhx: 0.2, lhy: 0.7, lhz: 0.6, rhx: 0.2, rhy: 0.7, rhz: 0.6, wp: 80, wy: 30, lfx: 0.2, rfx: -0.2, hp: -4 }, 'io'],
    [0.46, { py: -0.3, lean: 30, lhx: 0.8, lhy: -0.5, lhz: -0.3, rhx: 0.8, rhy: -0.5, rhz: -0.3, wp: -30, wy: -30, lfx: 0.56, rfx: -0.28, mouth: 0.8, hp: 16 }, 'in'],
    [0.62, { lean: 32 }, 'out'], [1.1, STALK, 'io']]), { contacts: [{ t: 0.46, id: 'hit' }], trail: [0.3, 0.7], face: 'angry', tags: ['attack'] }),
  mk('shatterdive', 'Heavy attack — shard-dive smash', 1.5, false, (t) => K0(t, [
    [0, STALK],
    [0.4, { py: -0.38, lean: 24, rhx: 0.2, rhy: 0.3, wp: 60, lfx: 0.2, rfx: -0.2, lfz: 0.3, rfz: 0.3, lhx: 0.2, lhy: 0.4, lhz: 0.5 }, 'io'],
    [0.7, { py: 0.35, px: 0.4, lean: 6, lfy: 0.5, rfy: 0.4, lfp: 30, rfp: 30, rhx: 0.5, rhy: 0.7, wp: 80, wOut: 1, hp: -8 }, 'snap'],
    [0.95, { py: -0.3, px: 1.0, lean: 38, lfx: 0.7, lfy: 0, rfy: 0, rfx: -0.2, rhx: 0.9, rhy: -0.7, wp: -62, ws: 8, mouth: 1, hp: 18 }, 'in'],
    [1.2, { py: -0.34, lean: 40 }, 'out'], [1.5, { ...STALK, px: 1.0 }, 'io']]), { contacts: [{ t: 0.95, id: 'hit' }, { t: 0.95, id: 'footL' }], trail: [0.7, 1.05], face: 'angry', tags: ['attack', 'heavy'] }),
  mk('dodge', 'Dodge — phase slide', 0.6, false, (t) => K0(t, [[0, STALK], [0.1, { ...STALK, py: -0.3, lean: 22, pz: 0.0 }, 'snap'], [0.22, { ...STALK, pz: 0.5, px: -0.2, lean: 8, hr: 20, lfy: 0.05, rfy: 0.05, eyes: 0.4 }, 'snap'], [0.6, { ...STALK, pz: 0.5, px: -0.2 }, 'out']]), { tags: ['evade'] }),
  mk('defend', 'Defense — crossed mirror-guard', 0.8, false, (t) => K0(t, [[0, STALK], [0.1, { ...STALK, py: -0.26, lean: 12, lhx: 0.6, lhy: 0.2, lhz: -0.4, rhx: 0.6, rhy: 0.15, rhz: -0.4, wp: 80, wy: 45, wOut: 1 }, 'snap'], [0.25, { lean: 7, px: -0.05 }, 'hit'], [0.8, { py: -0.24, lean: 10 }, 'io']]), { contacts: [{ t: 0.25, id: 'block' }] }),
  mk('hit', 'Hit reaction — glass flinch', 0.6, false, (t) => glitch(K0(t, [[0, STALK], [0.07, { ...STALK, px: -0.12, lean: -8, hp: -14, hr: 20, hy: 24, eyes: -0.7, mouth: 0.8, lhx: 0.1, lhz: 0.7, brow: 0.5 }, 'snap'], [0.3, { ...STALK, px: -0.08, lean: 14, hp: 6 }, 'out'], [0.6, STALK, 'io']]), t, 1.5), { face: 'injured', tags: ['reaction'] }),
  mk('injured', 'Injured — fracturing limp', 2.2, true, (t) => glitch({ ...REST, ...BASE, py: -0.12, lean: 22, side: 6, hipRoll: -5, hp: 16, hr: 14, lfx: 0.2, rfx: -0.12, lhx: 0.2, lhy: -0.8, rhx: 0.35, rhy: -0.4, wOut: 0.25, eyes: -0.2, mouth: 0.3 }, q12(t), 2), { face: 'injured', tags: ['state'] }),
  mk('clone', 'Signature — reflection cloning', 2.4, false, (t) => K0(t, [[0, STALK], [0.5, { ...STALK, py: -0.1, lean: 0, lhx: 0.2, lhy: 0.1, lhz: 0.9, rhx: 0.2, rhy: 0.1, rhz: 0.9, hp: -6, wp: 40, wy: 60, mouth: 0.4 }, 'io'], [1.5, { lhy: 0.2, rhy: 0.2, hr: 8, mouth: 0.8 }, 'sine'], [2.4, STALK, 'io']]), { face: 'fractured-grin', tags: ['signature'] }),
  mk('imprison', 'Signature — mirror imprisonment', 2.6, false, (t) => K0(t, [[0, STALK], [0.5, { ...STALK, py: -0.16, lean: 14, rhx: 0.8, rhy: -0.05, rhz: 0.1, wp: 10, wy: 4, wOut: 0.2, lhx: 0.85, lhy: 0.15, lhz: 0.05, twist: -20, hp: 6 }, 'snap'], [1.8, { rhx: 0.9, lhx: 0.95, hr: 4 }, 'io'], [2.1, { rhx: 0.35, lhx: 0.4, lhy: -0.3, lean: 24, mouth: 0.6 }, 'in'], [2.6, STALK, 'io']]), { face: 'fractured-grin', tags: ['signature'] }),
  mk('fragment', 'Signature — body fragmentation', 2.8, false, (t) => K0(t, [[0, STALK], [0.35, { ...STALK, py: -0.3, lean: 22 }, 'io'], [0.8, { py: 0.0, lean: -4, lhx: 0.3, lhy: 0.4, lhz: 1.0, rhx: 0.3, rhy: 0.4, rhz: 1.0, hp: -12, mouth: 1, lfx: 0.2, rfx: -0.2 }, 'snap'], [2.0, { hr: 6 }, 'sine'], [2.8, STALK, 'io']]), { face: 'fractured-grin', tags: ['signature'] }),
  mk('victory', 'Victory — mirror-grin, arms wide', 2.2, false, (t) => glitch(K0(t, [[0, STALK], [0.5, { ...BASE, py: -0.02, lean: -8, hp: -14, lhx: 0.1, lhy: 0.2, lhz: 1.0, rhx: 0.1, rhy: 0.2, rhz: 1.0, mouth: 1, wOut: 1, eyes: 0.3 }, 'back'], [2.2, { hr: -10 }, 'sine']]), t, 1), { face: 'fractured-grin', tags: ['finish'] }),
  mk('defeat', 'Defeat — collapse into shards', 2.0, false, (t) => glitch(K0(t, [[0, STALK], [0.5, { py: -0.4, lean: 20, hp: 14, eyes: -0.6 }, 'io'], [1.2, { py: -0.58, lean: 30, hp: 24, lfx: 0.4, rfx: -0.4, rfy: 0.18, rfp: 40, lhx: 0.1, lhy: -0.6, rhx: 0.2, rhy: -0.6, wOut: 0.1, eyes: -0.9 }, 'io'], [2.0, { hp: 30 }, 'sine']]), t, 1), { face: 'exhausted', tags: ['finish'] }),
];
