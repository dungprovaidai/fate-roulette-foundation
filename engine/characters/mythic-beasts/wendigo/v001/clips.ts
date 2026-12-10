// WENDIGO v001 — animation library (30 fps). Pure functions of local frame. Stalker vocabulary: slow, uncanny
// long-limb articulation, sudden bursts. Every attack: anticipation → weight transfer → contact → follow-through → recovery.
import { ClipDef, Pose, gaitFoot, keys, S } from '../../core/pose';
import { REST } from './rig';

const K = (f: number, ks: Parameters<typeof keys>[1]) => keys(f, ks, REST);
const legs = (f: number, dur: number, stride: number, lift: number, stance: number, dir = 1): Pose => {
  const L = gaitFoot((f / dur) * dir, stride, lift, stance), R = gaitFoot((f / dur) * dir + 0.5, stride, lift, stance);
  return { lfx: L.x + 8, lfy: 5 + L.y, lfp: Math.min(45, L.y * 1.6), rfx: R.x - 8, rfy: 5 + R.y, rfp: Math.min(45, R.y * 1.6) };
};
const C = (id: string, label: string, group: ClipDef['group'], frames: number, loop: boolean, pose: (f: number) => Pose, o: Partial<ClipDef> = {}): ClipDef => ({ id, label, group, frames, loop, pose, ...o });

export const CLIPS: ClipDef[] = [
  C('idle', 'Idle — patient wrongness', 'ambient', 120, true, (f) => ({
    bend: 14 + 2 * S(f, 120), nk: 20 + 3 * S(f, 120, 0.2), hp: -12 + 5 * S(f, 120, 0.55), hy: 8 * S(f, 240), hr: 4 * S(f, 120, 0.3), py: -4 + 1.2 * S(f, 60),
    lhx: 14 + 4 * S(f, 120, 0.2), rhx: 12 + 3 * S(f, 120, 0.6), lhz: 30 + 3 * S(f, 90), rhz: 30 + 3 * S(f, 90, 0.4), cl: 0.3 + 0.3 * S(f, 40), brow: 0.1, mouth: 0.05 + 0.04 * S(f, 60),
  })),
  C('breathe', 'Breathing — ambient frost steam', 'ambient', 90, true, (f) => ({
    bend: 14 + 3.5 * S(f, 90), py: -4 + 2 * S(f, 90, 0.25), lsh: 4 * S(f, 90), rsh: 4 * S(f, 90), nk: 20 - 3 * S(f, 90), hp: -12 + 2 * S(f, 90), mouth: 0.12 + 0.1 * S(f, 90),
    cl: 0.5 + 0.5 * S(f, 30, 0.2), lhx: 14 + 2 * S(f, 90), hy: 10 * S(f, 180, 0.3), eye: 0.95 + 0.05 * S(f, 20),
  })),
  C('stalk', 'Walk — stalking', 'locomotion', 56, true, (f) => {
    const s = S(f, 56);
    return {
      ...legs(f, 56, 34, 24, 0.62), bend: 24 + 2 * Math.abs(s), nk: 28, hp: -16, py: -10 - 5 * Math.abs(S(f, 56, 0.25)), pyaw: 3 * s, twist: -5 * s,
      lhx: 14 + 22 * S(f, 56, 0.5), rhx: 12 + 22 * S(f, 56), lhy: -108, rhy: -108, lhz: 32, rhz: 32, cl: 0.6, hy: -4 * s, brow: -0.2,
    };
  }, { groundSpeed: 2.2 }),
  C('lope', 'Run — long-limbed lope', 'locomotion', 34, true, (f) => {
    const s = S(f, 34), c = Math.abs(S(f, 34, 0.25));
    return {
      ...legs(f, 34, 64, 52, 0.4), ppitch: 10, bend: 34, nk: 30, hp: -22, py: -22 + 14 * c, pyaw: 5 * s, twist: -12 * s,
      lhx: 20 + 62 * S(f, 34, 0.5), rhx: 20 + 62 * S(f, 34), lhy: -92 + 22 * Math.max(0, S(f, 34, 0.5)), rhy: -92 + 22 * Math.max(0, S(f, 34)), lhz: 48, rhz: 48,
      cl: 1, mouth: 0.4, snarl: 1, brow: -0.8, eye: 1.05,
    };
  }, { groundSpeed: 8.8 }),
  C('turn', 'Turn — head leads, hips follow', 'locomotion', 40, false, (f) => K(f, [
    [0, { hy: 0 }], [8, { hy: 40, hp: -10, pyaw: 0, nk: 22 }, 'outQuad'], [30, { pyaw: 90, hy: 0, lfx: 22, rfx: -24, twist: 0 }, 'inOutCubic'], [40, { pyaw: 90, lfx: 10, rfx: -14, hy: 0 }],
  ])),
  C('alert', 'Alert — head snap and scent', 'ambient', 70, false, (f) => K(f, [
    [0, {}], [8, { bend: 6, nk: 8, hp: -30, mouth: 0.1 }, 'outExpo'], [24, { hy: 24, hp: -34, mouth: 0.35, cl: 1, lhx: 30, rhx: 30, lhy: -90, rhy: -90, py: -10 }], [42, { hy: -22, hp: -26, mouth: 0.2 }], [70, { hy: 0, bend: 14, nk: 20, hp: -12, mouth: 0.05, py: -4, cl: 0.3 }],
  ])),
  C('ready', 'Ready — predator crouch', 'combat', 80, true, (f) => ({
    py: -34 + 2 * S(f, 80), bend: 34 + 2 * S(f, 80), nk: 34, hp: -26, ppitch: 4, lfx: 34, rfx: -34, lfz: 34, rfz: 34, lfw: 15, rfw: -15,
    lhx: 62 + 5 * S(f, 80), lhy: -34, lhz: 46, rhx: 58 + 5 * S(f, 80, 0.5), rhy: -30, rhz: 46, cl: 0.9, brow: -0.8, snarl: 0.8, mouth: 0.3, wp: 30, pup: 1.2,
    lg: 0,
  })),
  C('attack_swipe', 'Basic attack — claw rake', 'combat', 44, false, (f) => K(f, [
    [0, { py: -8, bend: 20 }], [11, { rhx: -34, rhy: 40, rhz: 78, bend: 8, twist: -30, py: -22, rfx: -34, lfx: 34, hp: -20, cl: 0, mouth: 0.4, brow: -0.7 }, 'inOutQuad'],
    [16, { rhx: 104, rhy: -20, rhz: -12, bend: 36, twist: 34, ppitch: 12, py: -14, lfx: 46, rfx: -30, hp: -22, cl: 0.7, snarl: 1 }, 'inExpo'],
    [24, { rhx: 90, rhy: -52, rhz: -30, bend: 40, twist: 42, ppitch: 10, cl: 1 }, 'outCubic'], [44, {}, 'inOutCubic'],
  ]), { contacts: [{ frame: 16, type: 'hit', socket: 'fx_claw_r', note: 'claw contact' }] }),
  C('attack_bite', 'Secondary attack — lunging bite', 'combat', 52, false, (f) => K(f, [
    [0, {}], [14, { bend: -2, nk: -2, hp: -6, py: -26, px: -14, lhx: -20, rhx: -20, lhy: -70, rhy: -70, lhz: 70, rhz: 70, mouth: 0.9, snarl: 1, lfx: 30, rfx: -30 }, 'inOutQuad'],
    [20, { bend: 52, nk: 44, hp: 18, px: 40, py: -22, mouth: 1, lhx: 54, rhx: 54, lhy: -46, rhy: -46, lfx: 52, rfx: -24, ppitch: 12 }, 'inExpo'],
    [23, { mouth: 0.04, hp: 22, px: 44, brow: -1, eye: 1.1 }, 'inCubic'], [34, { mouth: 0.2, px: 30, bend: 42, hp: 14 }, 'outCubic'], [52, {}, 'inOutCubic'],
  ]), { contacts: [{ frame: 23, type: 'hit', socket: 'fx_mouth', note: 'jaw snap' }] }),
  C('attack_heavy', 'Heavy attack — glaive cleave', 'combat', 70, false, (f) => K(f, [
    [0, { wp: 12, lg: 0 }], [22, { rhx: 4, rhy: 82, rhz: 18, lhx: 4, lhy: 60, lg: 78, lhz: 14, wp: -68, bend: -4, nk: 4, hp: -18, py: -14, ppitch: -4, lfx: 28, rfx: -30, eye: 1.2, mouth: 0.5 }, 'inOutQuad'],
    [29, { wp: 20, rhx: 60, rhy: 40, lhx: 60, lhy: 20, bend: 28, py: -22, ppitch: 6 }, 'inExpo'],
    [33, { wp: 108, rhx: 96, rhy: -58, lhx: 96, lhy: -76, bend: 52, nk: 40, hp: -10, py: -34, ppitch: 12, lfx: 56, rfx: -28, mouth: 0.8, snarl: 1 }, 'inCubic'],
    [38, { wp: 104, bend: 54, py: -36 }, 'linear'], [44, { wp: 100, bend: 50 }], [70, { wp: 12, rhx: 12, rhy: -112, lhx: 14, lhy: -112, lg: 0, lhz: 30, rhz: 30, bend: 14, py: -4, lfx: 10, rfx: -14, nk: 20, hp: -12, ppitch: 3, mouth: 0.05, snarl: 0 }, 'inOutCubic'],
  ]), { weapon: 'required', contacts: [{ frame: 33, type: 'weapon', socket: 'weapon_blade', note: 'glaive impact' }] }),
  C('dodge', 'Dodge — serpentine sidestep', 'combat', 32, false, (f) => K(f, [
    [0, {}], [6, { py: -20, bend: 26, pz: 4, lfz: 30, rfz: 30 }, 'outQuad'], [13, { pz: -52, lean: -22, proll: -8, bend: 26, py: -12, rfz: 6, lfz: 56, lhx: -10, rhx: 36, lhy: -60, rhy: -30, lhz: 80, hy: 24, brow: -0.4 }, 'outExpo'],
    [32, { pz: 0 }, 'inOutCubic'],
  ])),
  C('defend', 'Defense — antler guard', 'combat', 48, true, (f) => ({
    py: -14, bend: 26, nk: 34, hp: 20 + 2 * S(f, 24), ppitch: 5, lfx: 26, rfx: -26, lfz: 28, rfz: 28, lhx: 44, lhy: 14, lhz: 6, rhx: 44, rhy: 18, rhz: 6, lel: 6, rel: 6, cl: 1,
    brow: -0.6, snarl: 0.6, eye: 0.7, mouth: 0.15 + 0.05 * S(f, 12), twist: 2 * S(f, 24),
  })),
  C('hit', 'Hit reaction — recoil', 'reaction', 30, false, (f) => K(f, [
    [0, {}], [4, { px: -22, ppitch: -14, bend: -4, nk: 4, hp: -34, lhx: -20, rhx: -10, lhy: -70, rhy: -70, lhz: 70, rhz: 70, eye: 1.3, mouth: 0.7, brow: 0.7, py: 2 }, 'outExpo'],
    [12, { px: -14, ppitch: -8, hp: -22, mouth: 0.4 }], [30, {}, 'inOutCubic'],
  ])),
  C('injured', 'Injured — dragging limp', 'reaction', 84, true, (f) => ({
    bend: 34, nk: 34, hp: 6, py: -18 + 2 * S(f, 42), pz: 7 * S(f, 84), proll: 3 * S(f, 84), lfx: 4, rfx: -22 + 6 * S(f, 84), rfz: 28, lfz: 26, rfp: 12,
    lhx: 20, lhy: -100, lhz: 40, rhx: 28, rhy: -26, rhz: 10, rel: 3, eye: 0.55, brow: 0.55, mouth: 0.35, snarl: 0.3, pup: 0.7, hy: -8 * S(f, 84), cl: 0.9,
  })),
  C('retreat', 'Retreat — backward slink', 'locomotion', 52, true, (f) => ({
    ...legs(f, 52, 26, 16, 0.65, -1), bend: 30, nk: 18, hp: -4, hy: 36, py: -12, lhx: 10 + 10 * S(f, 52), rhx: 10 - 10 * S(f, 52), lhy: -100, rhy: -100, eye: 0.8, brow: 0.6, mouth: 0.25, snarl: 0.5,
  }), { groundSpeed: -1.7 }),
  C('ability_pursuit', 'Ability — predatory pursuit', 'ability', 96, false, (f) => {
    const env = Math.min(1, f / 14) * Math.min(1, (96 - f) / 14);
    const s = S(f, 26), c = Math.abs(S(f, 26, 0.25));
    const base = K(f, [[0, {}], [10, { py: -42, bend: 38, nk: 36, hp: -28, lfx: 38, rfx: -38, lhx: 72, rhx: 66, lhy: -44, rhy: -40, snarl: 1, brow: -1 }, 'inOutQuad']]);
    return { ...base, ...(f > 10 ? { ...legs(f, 26, 72, 58, 0.38), ppitch: 13 * env, bend: 52 * env + base.bend * (1 - env), py: -48 * env - 10 + 18 * c * env, twist: -14 * s * env,
      lhx: 24 + 74 * S(f, 26, 0.5), rhx: 24 + 74 * S(f, 26), lhy: -60 + 20 * Math.max(0, S(f, 26, 0.5)), rhy: -60 + 20 * Math.max(0, S(f, 26)), hp: -30, nk: 40, cl: 1, snarl: 1, mouth: 0.5 } : {}) };
  }, { groundSpeed: 10 }),
  C('ability_camo', 'Ability — frost camouflage', 'ability', 100, false, (f) => K(f, [
    [0, {}], [16, { py: -50, bend: 46, nk: 36, hp: -4, lfx: 30, rfx: -30, lfz: 36, rfz: 36, lhx: 70, rhx: 64, lhy: -50, rhy: -50, lhz: 50, rhz: 50, eye: 0.7, brow: -0.2 }, 'inOutCubic'],
    [60, { py: -52 + 1.5, bend: 47, eye: 0.6 }, 'linear'], [84, { py: -40, bend: 38, eye: 1.1, hp: -20, snarl: 0.8 }, 'inOutCubic'], [100, {}, 'inOutCubic'],
  ])),
  C('ability_aura', 'Ability — freezing aura', 'ability', 112, false, (f) => K(f, [
    [0, {}], [18, { py: -22, bend: 8, nk: 8, hp: -6, lhx: 4, rhx: 4, lhy: -80, rhy: -80, lhz: 36, rhz: 36, lfz: 28, rfz: 28, eye: 0.9 }, 'inOutQuad'],
    [34, { py: 12, bend: -8, nk: -4, hp: -34, lhx: -6, rhx: -6, lhy: 20, rhy: 20, lhz: 132, rhz: 132, lsh: 10, rsh: 10, mouth: 1, eye: 1.4, brow: 0.2, pup: 1.8, cl: 0.3, lfz: 40, rfz: 40 }, 'outExpo'],
    [84, { py: 8, mouth: 0.9, lhz: 128, rhz: 128 }, 'linear'], [112, {}, 'inOutCubic'],
  ])),
  C('victory', 'Victory — hollow howl', 'emote', 100, true, (f) => K(f % 100, [
    [0, {}], [20, { bend: -8, nk: -6, hp: -42, lhx: -10, rhx: -10, lhy: 10, rhy: 10, lhz: 110, rhz: 110, mouth: 1, eye: 1.3, pup: 1.8 }, 'outCubic'],
    [70, { bend: -10, hp: -44, mouth: 0.8, lhz: 118, rhz: 118 }, 'linear'], [100, {}, 'inOutCubic'],
  ])),
  C('defeat', 'Defeat — collapse into snow', 'reaction', 90, false, (f) => K(f, [
    [0, {}], [14, { bend: 30, nk: 30, hp: 10, py: -30, lfx: 20, rfx: -18, eye: 0.5, mouth: 0.4, brow: 0.8 }, 'outQuad'],
    [38, { py: -112, bend: 48, ppitch: 24, nk: 38, lfx: 36, rfx: -30, lfy: 5, rfy: 20, lfp: 30, rfp: 40, lhx: 70, rhx: 60, lhy: -60, rhy: -50, eye: 0.3 }, 'inQuad'],
    [60, { py: -128, ppitch: 38, bend: 56, px: 18, lhx: 100, rhx: 80, lhy: -100, rhy: -90, eye: 0.15, mouth: 0.6 }, 'outQuad'],
    [90, { eye: 0.08, px: 20 }, 'outCubic'],
  ])),
];
