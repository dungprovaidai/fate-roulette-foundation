// Cú Chulainn animation library — athletic, fast, aggressive. Spear vocabulary: coil → explosive lunge → follow-through → reset.
// Authored in limb-length units (see engine/studio/humanoid.ts). All clips are pure functions of local time (seconds).
import { HPose, K, REST, gait, keys } from '../../../../engine/studio/humanoid';
import { Clip } from '../../../../engine/studio/character';
import { noise1 } from '../../../../engine/core/math';

const CARRY: Partial<HPose> = { rhx: 0.04, rhy: -0.97, rhz: 0.14, wp: 87, wy: 0, grip: 0, lhx: 0.2, lhy: -0.52, lhz: 0.36 };
const GUARD: Partial<HPose> = {
  py: -0.15, lean: 9, twist: 24, hipYaw: -14, hp: 4, hy: -5, lfx: 0.36, rfx: -0.3, lfz: 0.18, rfz: 0.26, rfp: 6,
  rhx: 0.26, rhy: -0.5, rhz: 0.12, grip: 1, wp: 16, wy: -4, ws: 0, lhx: 0.5, lhy: -0.1, lhz: 0.1,
};
const mk = (id: string, label: string, dur: number, loop: boolean, pose: (t: number) => HPose, o: Partial<Clip> = {}): Clip => ({ id, label, dur, loop, pose, ...o });
const K0 = (t: number, ks: K[]) => keys(t, ks);
const shake = (p: HPose, t: number, a: number): HPose => ({ ...p, lean: p.lean + noise1(t * 38, 3) * a * 3, side: p.side + noise1(t * 33, 8) * a * 4, hy: p.hy + noise1(t * 29, 5) * a * 5, py: p.py + noise1(t * 41, 9) * a * 0.012 });

export const clips: Clip[] = [
  mk('idle', 'Idle — spear planted', 2.6, true, (t) => K0(t, [
    [0, { ...CARRY, py: -0.02, lean: 2, twist: 6, hipYaw: -4, hp: 1, lfx: 0.1, rfx: -0.1, lfz: 0.14, rfz: 0.16, eyes: 0 }],
    [1.3, { py: -0.036, lean: 3.4, twist: 9, hp: 3, hy: -5, lhy: -0.5, rhy: -0.95, lfx: 0.12, rfx: -0.08, hipRoll: 2, side: 1.5 }, 'sine'],
    [2.6, { ...CARRY, py: -0.02, lean: 2, twist: 6, hipYaw: -4, hp: 1, lfx: 0.1, rfx: -0.1, lfz: 0.14, rfz: 0.16, eyes: 0 }, 'sine'],
  ])),
  mk('breathe', 'Ambient — breathing', 3.2, true, (t) => ({ ...REST, ...CARRY, py: -0.02 - 0.006 * Math.sin(t * 2 * Math.PI / 3.2), lean: 2 + 1.1 * Math.sin(t * 2 * Math.PI / 3.2), twist: 7, hipYaw: -4, hp: 2, side: 0.6 * Math.sin(t * 1.4), lfz: 0.14, rfz: 0.16, lhy: -0.5 - 0.01 * Math.sin(t * 2 * Math.PI / 3.2) }), { tags: ['ambient'] }),
  mk('walk', 'Walk — long predatory stride', 1.0, true, (t) => gait(t / 1.0, { stride: 0.28, lift: 0.13, duty: 0.6, bob: 0.025, arm: 0.35, lean: 5, sway: 7, twist: 0.9, vel: 80 }, { ...CARRY, lhx: 0.05 + 0.3 * Math.sin(t * 2 * Math.PI), lhy: -0.9, lhz: 0.12, rhx: 0.04, rhy: -0.97, rhz: 0.14, hy: 0 }), { rootSpeed: 80, contacts: [{ t: 0, id: 'footL' }, { t: 0.5, id: 'footR' }] }),
  mk('run', 'Run — sprint, spear low', 0.58, true, (t) => gait(t / 0.58, { stride: 0.52, lift: 0.32, duty: 0.34, bob: 0.075, arm: 0.75, lean: 16, sway: 11, twist: 1.2, run: true, vel: 330, footPitch: 1.5 }, { rhx: 0.42, rhy: -0.42, rhz: 0.1, wp: 6, wy: -3, ws: 22, grip: 0, lhy: -0.5, hp: -4 }), { rootSpeed: 330, contacts: [{ t: 0.1, id: 'footL' }, { t: 0.39, id: 'footR' }] }),
  mk('turn', 'Turn — pivot and re-guard', 0.8, false, (t) => K0(t, [
    [0, { ...GUARD, py: -0.1, spin: 0 }],
    [0.25, { ...GUARD, py: -0.22, spin: 20, hp: 8, lean: 14, lfx: 0.1, rfx: -0.1, rfp: 10, twist: 36, wp: 8 }, 'io'],
    [0.55, { ...GUARD, py: -0.14, spin: 165, lfx: 0.3, rfx: -0.26, twist: 18 }, 'snap'],
    [0.8, { ...GUARD, py: -0.15, spin: 180 }, 'out'],
  ]), { contacts: [{ t: 0.55, id: 'pivot' }] }),
  mk('alert', 'Alert — snap to threat', 1.4, false, (t) => K0(t, [
    [0, { ...CARRY, py: -0.02, lean: 2 }],
    [0.16, { ...GUARD, py: -0.24, lean: 16, hp: 10, hy: 24, eyes: 0.3, brow: -0.4, raise: 0.4, grip: 0.6, wp: 30, mouth: 0.1 }, 'snap'],
    [0.7, { ...GUARD, py: -0.2, lean: 13, hp: 8, hy: -26, eyes: 0.25, brow: -0.5, wp: 22, grip: 0.9 }, 'io'],
    [1.4, { ...GUARD, py: -0.17, lean: 11, hp: 5, hy: -4, eyes: 0, brow: -0.6, grip: 1 }, 'io'],
  ]), { face: 'angry' }),
  mk('ready', 'Ready stance — bouncing guard', 0.7, true, (t) => {
    const b = Math.sin((t / 0.7) * Math.PI * 2);
    return { ...REST, ...GUARD, py: -0.15 + 0.022 * b, lfy: 0.02 * Math.max(0, b), rfy: 0.012 * Math.max(0, -b), wp: 16 + 3 * b, wy: -4 - 2 * b, hr: 1.5 * b, lean: 9 + b, brow: -0.2 };
  }, { face: 'confident' }),
  mk('thrust', 'Basic attack — lunging thrust', 1.0, false, (t) => K0(t, [
    [0, GUARD],
    [0.3, { py: -0.21, lean: 4, twist: 52, hipYaw: -30, hp: 6, lfx: 0.26, rfx: -0.4, rhx: -0.08, rhy: -0.44, rhz: 0.18, wp: 10, wy: 10, ws: -22, brow: -0.7, mouth: 0.1 }, 'io'],
    [0.46, { py: -0.23, lean: 21, twist: -6, hipYaw: 14, hp: 8, lfx: 0.74, rfx: -0.36, lfp: -6, rhx: 0.94, rhy: -0.08, rhz: 0.02, wp: 4, wy: -2, ws: 30, mouth: 0.8, brow: -0.9, eyes: -0.15 }, 'in'],
    [0.58, { lean: 24, ws: 34, rhx: 0.98 }, 'out'],
    [1.0, GUARD, 'io'],
  ]), { contacts: [{ t: 0.3, id: 'anticipation' }, { t: 0.46, id: 'hit' }, { t: 0.46, id: 'footL' }], trail: [0.32, 0.62], face: 'angry', tags: ['attack'] }),
  mk('sweep', 'Secondary attack — rising crescent sweep', 1.1, false, (t) => K0(t, [
    [0, GUARD],
    [0.28, { py: -0.26, lean: 6, twist: 60, hipYaw: -34, rhx: 0.0, rhy: -0.75, rhz: 0.34, wp: -14, wy: 62, ws: -10, lfx: 0.3, rfx: -0.4, hp: 6, brow: -0.6 }, 'io'],
    [0.5, { py: -0.2, lean: 12, twist: -40, hipYaw: 26, lfx: 0.6, rfx: -0.3, rhx: 0.7, rhy: -0.08, rhz: -0.1, wp: 28, wy: -52, ws: 18, mouth: 0.7, brow: -0.9 }, 'in'],
    [0.66, { twist: -52, lean: 14, wp: 46, wy: -68, rhx: 0.72, rhy: 0.1 }, 'out'],
    [1.1, GUARD, 'io'],
  ]), { contacts: [{ t: 0.5, id: 'hit' }], trail: [0.3, 0.7], face: 'angry', tags: ['attack'] }),
  mk('heavy', 'Heavy attack — leaping impale', 1.5, false, (t) => K0(t, [
    [0, GUARD],
    [0.32, { py: -0.36, lean: 20, twist: 40, hipYaw: -20, lfx: 0.2, rfx: -0.2, lfz: 0.24, rfz: 0.24, rhx: 0.2, rhy: -0.2, wp: 55, wy: 0, ws: -10, hp: 10, brow: -0.8 }, 'io'],
    [0.62, { py: 0.17, px: 0.28, lean: 6, twist: 10, hipYaw: 0, lfx: 0.5, lfy: 0.45, rfx: 0.1, rfy: 0.32, lfp: 25, rfp: 25, rhx: 0.55, rhy: 0.55, rhz: 0.04, wp: 62, wy: 0, ws: 0, hp: -4, mouth: 0.6 }, 'snap'],
    [0.84, { py: -0.18, px: 0.62, lean: 30, twist: -8, hipYaw: 12, lfx: 0.76, lfy: 0, rfx: -0.18, rfy: 0.02, lfp: 0, rfp: 18, rhx: 0.84, rhy: -0.28, rhz: 0, wp: -48, wy: -3, ws: 28, hp: 12, mouth: 1, brow: -1 }, 'in'],
    [1.05, { py: -0.26, px: 0.62, lean: 32, ws: 32, wp: -52 }, 'out'],
    [1.5, { ...GUARD, px: 0.62 }, 'io'],
  ]), { contacts: [{ t: 0.84, id: 'hit' }, { t: 0.84, id: 'footL' }, { t: 0.62, id: 'apex' }], trail: [0.6, 0.9], face: 'angry', tags: ['attack', 'heavy'], rootSpeed: 0 }),
  mk('dodge', 'Dodge — back-hop sidestep', 0.8, false, (t) => K0(t, [
    [0, GUARD],
    [0.14, { py: -0.32, lean: 14, twist: 30, lfx: 0.12, rfx: -0.12, lfz: 0.3, rfz: 0.3 }, 'io'],
    [0.38, { px: -0.55, pz: 0.12, py: 0.05, lean: -9, hp: -2, twist: 10, lfx: -0.1, lfy: 0.18, rfx: -0.4, rfy: 0.14, lfp: 14, rfp: 14, wp: 28, wy: 14, eyes: 0.2 }, 'snap'],
    [0.6, { px: -0.62, pz: 0.12, py: -0.28, lean: 16, lfx: 0.0, rfx: -0.3, lfy: 0, rfy: 0 }, 'in'],
    [0.8, { ...GUARD, px: -0.6, pz: 0 }, 'out'],
  ]), { contacts: [{ t: 0.38, id: 'airborne' }, { t: 0.6, id: 'footL' }, { t: 0.6, id: 'footR' }], tags: ['evade'] }),
  mk('defend', 'Defense — shaft parry', 0.9, false, (t) => K0(t, [
    [0, GUARD],
    [0.12, { py: -0.24, lean: 10, twist: 0, hipYaw: 0, lfx: 0.3, rfx: -0.28, rhx: 0.5, rhy: -0.05, rhz: 0.0, wp: 24, wy: 78, grip: 1, ws: 0, brow: -0.8 }, 'snap'],
    [0.28, { py: -0.22, lean: 6, px: -0.05, hp: 4, wp: 28, wy: 74, eyes: -0.25, mouth: 0.3 }, 'hit'],
    [0.9, { py: -0.2, lean: 9, twist: 8, wp: 22, wy: 70, px: 0 }, 'io'],
  ]), { contacts: [{ t: 0.28, id: 'block' }], face: 'angry' }),
  mk('hit', 'Hit reaction — recoil', 0.7, false, (t) => K0(t, [
    [0, GUARD],
    [0.09, { px: -0.14, py: -0.1, lean: -14, side: -5, hp: -12, twist: 6, rhx: 0.1, rhy: -0.3, lhx: 0.2, wp: 30, grip: 0.5, eyes: -0.9, brow: 0.8, mouth: 0.6, lfx: 0.12 }, 'snap'],
    [0.3, { px: -0.1, py: -0.18, lean: 8, hp: 6, eyes: -0.4, brow: 0.4, mouth: 0.25, grip: 0.8 }, 'out'],
    [0.7, GUARD, 'io'],
  ]), { face: 'injured', tags: ['reaction'] }),
  mk('injured', 'Injured — spear as crutch', 2.4, true, (t) => {
    const b = Math.sin((t / 2.4) * Math.PI * 2);
    return { ...REST, ...CARRY, px: 0, py: -0.1 - 0.008 * b, lean: 20 + 2 * b, side: 6, hipRoll: -4, hp: 14, hy: 4, twist: 4, rhx: 0.1, rhy: -0.78, rhz: 0.04, wp: 82, wy: 2, ws: 0, lhx: 0.3, lhy: -0.35, lhz: -0.15, lfx: 0.22, rfx: -0.1, rfy: 0.0, lfz: 0.12, eyes: -0.4, mouth: 0.2, grip: 0 };
  }, { face: 'injured', tags: ['state'] }),
  mk('precision', 'Signature — precision spear flurry', 2.4, false, (t) => K0(t, [
    [0, GUARD],
    [0.3, { py: -0.2, lean: 8, twist: 40, rhx: 0.12, rhy: -0.52, wp: 22, wy: 4, ws: -18, brow: -0.6 }, 'io'],
    [0.42, { py: -0.22, lean: 17, twist: 0, lfx: 0.62, rhx: 0.92, rhy: -0.02, wp: 20, wy: -1, ws: 28, mouth: 0.4 }, 'in'], // high
    [0.58, { lean: 11, twist: 30, rhx: 0.1, rhy: -0.5, wp: 14, ws: -14, lfx: 0.4 }, 'snap'],
    [0.7, { py: -0.32, lean: 22, twist: 4, lfx: 0.7, rhx: 0.9, rhy: -0.4, wp: -18, wy: -2, ws: 28, mouth: 0.4 }, 'in'], // low
    [0.88, { py: -0.26, lean: 12, twist: 34, rhx: 0.08, rhy: -0.55, wp: 12, ws: -14, lfx: 0.45 }, 'snap'],
    [1.0, { py: -0.22, lean: 19, twist: -2, lfx: 0.76, rhx: 0.96, rhy: -0.14, wp: 3, wy: 0, ws: 34, mouth: 0.8 }, 'in'], // killing blow
    [1.5, { py: -0.22, lean: 20, ws: 36, rhx: 0.98 }, 'out'],
    [2.4, GUARD, 'io'],
  ]), { contacts: [{ t: 0.42, id: 'hit' }, { t: 0.7, id: 'hit' }, { t: 1.0, id: 'hit' }], trail: [0.3, 1.2], face: 'confident', tags: ['signature'] }),
  mk('gaebolg', 'Signature — Gáe Bolg strike', 2.6, false, (t) => K0(t, [
    [0, GUARD],
    [0.45, { py: -0.1, lean: -4, twist: 20, hipYaw: -10, rfx: -0.12, rfy: 0, lfx: 0.12, lfy: 0.62, lfp: 40, lfz: 0.14, rhx: 0.3, rhy: -0.5, wp: 4, wy: 0, grip: 1, ws: 0, hp: 4, eyes: 0.2, brow: -0.8 }, 'io'], // foot under the shaft
    [0.9, { py: -0.2, lean: 6, twist: 56, hipYaw: -30, lfy: 0.5, lfx: 0.1, lfp: 30, rhx: -0.1, rhy: -0.4, wp: -4, ws: -26, brow: -1, mouth: 0.2 }, 'io'], // coil, spear glowing
    [1.15, { py: -0.26, lean: 26, twist: -10, hipYaw: 18, lfy: 0, lfx: 0.84, lfp: -8, rfx: -0.4, rhx: 1.0, rhy: -0.02, rhz: 0, wp: 2, wy: 0, ws: 36, mouth: 1, brow: -1, eyes: -0.2 }, 'in'], // release
    [1.6, { py: -0.27, lean: 28, ws: 38 }, 'out'],
    [2.6, GUARD, 'io'],
  ]), { contacts: [{ t: 0.9, id: 'charge' }, { t: 1.15, id: 'release' }, { t: 1.15, id: 'footL' }], trail: [1.0, 1.5], face: 'angry', tags: ['signature'] }),
  mk('frenzy', 'Signature — battle frenzy (ríastrad)', 3.0, false, (t) => {
    const p = K0(t, [
      [0, { ...GUARD, py: -0.1 }],
      [0.6, { py: -0.32, lean: 22, hp: 18, twist: 0, hipYaw: 0, lfx: 0.18, rfx: -0.18, lfz: 0.3, rfz: 0.3, rhx: 0.3, rhy: -0.3, rhz: 0.3, wp: 40, wy: 0, grip: 0.8, lhx: 0.3, lhy: -0.4, lhz: 0.3, eyes: -0.4, brow: -1, mouth: 0.2 }, 'io'],
      [1.2, { py: -0.14, lean: -8, hp: -22, side: 0, rhx: 0.4, rhy: 0.35, rhz: 0.5, lhx: 0.4, lhy: 0.3, lhz: 0.55, wp: 70, wy: 0, grip: 0, mouth: 1.2, eyes: 0.3, brow: -1, lfx: 0.1, rfx: -0.1 }, 'snap'], // roar
      [2.2, { py: -0.2, lean: 8, hp: 6, rhx: 0.3, rhy: -0.4, rhz: 0.2, lhx: 0.4, lhy: -0.1, lhz: 0.2, wp: 20, wy: -6, grip: 1, mouth: 0.6, eyes: 0.2, brow: -1, twist: 14 }, 'io'],
      [3.0, GUARD, 'io'],
    ]);
    const a = t > 0.4 && t < 2.4 ? 1 : 0;
    return shake(p, t, a);
  }, { face: 'angry', tags: ['signature'] }),
  mk('victory', 'Victory — spear raised, war cry', 2.2, false, (t) => K0(t, [
    [0, GUARD],
    [0.5, { py: -0.08, lean: -6, hp: -12, rhx: 0.35, rhy: 0.5, rhz: 0.15, wp: 82, grip: 0, lhx: 0.4, lhy: 0.5, lhz: 0.5, mouth: 1, brow: -0.2, eyes: 0.1, twist: 0, hipYaw: 0, lfx: 0.12, rfx: -0.12, lfz: 0.26 }, 'back'],
    [1.5, { py: -0.1, lean: -5, hp: -8, mouth: 0.5, rhy: 0.45, lhy: 0.4, eyes: 0 }, 'io'],
    [2.2, { ...CARRY, py: -0.03, lean: 0, hp: 0, mouth: 0.1, rhx: 0.04, rhy: -0.97, lhx: 0.2, lhy: -0.52, twist: 4, wp: 86 }, 'io'],
  ]), { face: 'confident', tags: ['finish'] }),
  mk('defeat', 'Defeat — down on one knee', 2.2, false, (t) => K0(t, [
    [0, GUARD],
    [0.5, { py: -0.3, lean: 14, hp: 12, eyes: -0.6, brow: 0.8, mouth: 0.3, lfx: 0.3, rfx: -0.3, rhx: 0.1, rhy: -0.7, wp: 70, grip: 0.4 }, 'io'],
    [1.2, { py: -0.52, lean: 22, hp: 22, side: 6, lfx: 0.42, lfy: 0, rfx: -0.4, rfy: 0.18, rfp: 40, rhx: 0.1, rhy: -0.72, wp: 82, wy: 0, grip: 0, lhx: 0.2, lhy: -0.5, lhz: -0.1, eyes: -0.7, brow: 0.9 }, 'io'],
    [2.2, { py: -0.56, lean: 30, hp: 28, eyes: -0.95, mouth: 0.1 }, 'sine'],
  ]), { face: 'exhausted', tags: ['finish'] }),
];
