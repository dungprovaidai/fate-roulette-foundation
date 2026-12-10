// WEREWOLF v001 — animation library. Protector vocabulary: heavy, grounded, springy; bipedal and quadrupedal gaits.
import { ClipDef, Pose, gaitFoot, keys, S } from '../../core/pose';
import { REST } from './rig';

const K = (f: number, ks: Parameters<typeof keys>[1]) => keys(f, ks, REST);
const legs = (f: number, dur: number, stride: number, lift: number, stance: number, dir = 1): Pose => {
  const L = gaitFoot((f / dur) * dir, stride, lift, stance), R = gaitFoot((f / dur) * dir + 0.5, stride, lift, stance);
  return { lfx: L.x + 12, lfy: 5 + L.y, lfp: Math.min(40, L.y * 1.8), rfx: R.x - 10, rfy: 5 + R.y, rfp: Math.min(40, R.y * 1.8) };
};
const GN = (py: number) => -(112 + py + 58 + 12) + 8; // chest-space y that touches ground in world-target mode
/** quadruped gait: hands in world space (aW=1), diagonal pairs */
const quad = (f: number, dur: number, stride: number, lift: number, stance: number, py: number, bend: number): Pose => {
  const rl = gaitFoot(f / dur, stride, lift, stance), rr = gaitFoot(f / dur + 0.5, stride, lift, stance);
  const fl = gaitFoot(f / dur + 0.5, stride * 0.9, lift, stance), fr = gaitFoot(f / dur, stride * 0.9, lift, stance);
  return {
    aW: 1, py, bend, ppitch: 0, nk: -bend * 0.55, hp: -8, lfx: rl.x + 4, lfy: 5 + rl.y, lfz: 26, lfp: rl.y, rfx: rr.x - 4, rfy: 5 + rr.y, rfz: 26, rfp: rr.y,
    lhx: 100 + fl.x, lhy: GN(py) + fl.y, lhz: 36, rhx: 100 + fr.x, rhy: GN(py) + fr.y, rhz: 36, cl: 0, tp: -14, tc: 2,
  };
};
const C = (id: string, label: string, group: ClipDef['group'], frames: number, loop: boolean, pose: (f: number) => Pose, o: Partial<ClipDef> = {}): ClipDef => ({ id, label, group, frames, loop, pose, ...o });
const RT: Pose = { aW: 0 };

export const CLIPS: ClipDef[] = [
  C('idle', 'Idle — guardian stance', 'ambient', 110, true, (f) => ({ bend: 20 + 2 * S(f, 110), py: -6 + 1.4 * S(f, 55), nk: 12 + 2 * S(f, 110, 0.3), hp: -12 + 3 * S(f, 110, 0.6), hy: 10 * S(f, 220), lhx: 8 + 3 * S(f, 110), rhx: 8 - 3 * S(f, 110), lsh: 2 * S(f, 110), rsh: 2 * S(f, 110), ear: 0.3 + 0.3 * Math.max(0, S(f, 70)), tw: 8, tp: -38 + 4 * S(f, 110), cl: 0.4 })),
  C('breathe', 'Breathing — heavy chest, steam', 'ambient', 80, true, (f) => ({ bend: 20 + 4 * S(f, 80), py: -6 + 2.5 * S(f, 80, 0.25), lsh: 5 * S(f, 80), rsh: 5 * S(f, 80), nk: 12 - 3 * S(f, 80), mouth: 0.14 + 0.1 * S(f, 80), ear: 0.2 + 0.2 * S(f, 50), tw: 4, cl: 0.6 })),
  C('walk', 'Walk — bipedal prowl', 'locomotion', 52, true, (f) => { const s = S(f, 52); return { ...legs(f, 52, 28, 20, 0.62), bend: 22, nk: 12, py: -8 - 4 * Math.abs(S(f, 52, 0.25)), pyaw: 3 * s, twist: -6 * s, lhx: 8 + 22 * S(f, 52, 0.5), rhx: 8 + 22 * S(f, 52), lhy: -86, rhy: -86, tw: 9, ts: 0.18, hy: -4 * s }; }, { groundSpeed: 1.9 }),
  C('run', 'Run — bipedal sprint', 'locomotion', 30, true, (f) => { const s = S(f, 30); return { ...legs(f, 30, 52, 42, 0.4), ppitch: 12, bend: 34, nk: 16, py: -20 + 12 * Math.abs(S(f, 30, 0.25)), pyaw: 4 * s, twist: -12 * s, lhx: 12 + 56 * S(f, 30, 0.5), rhx: 12 + 56 * S(f, 30), lhy: -72 + 20 * Math.max(0, S(f, 30, 0.5)), rhy: -72 + 20 * Math.max(0, S(f, 30)), mouth: 0.35, snarl: 0.6, brow: -0.7, ear: -0.6, tp: 0, tw: 3, ts: 0.3, cl: 1 }; }, { groundSpeed: 7.5 }),
  C('walk_quad', 'Walk — quadrupedal', 'locomotion', 48, true, (f) => ({ ...quad(f, 48, 30, 20, 0.62, -50, 62), pz: 3 * S(f, 48), twist: 5 * S(f, 48), tw: 10, ts: 0.2 }), { groundSpeed: 1.9 }),
  C('run_quad', 'Run — quadrupedal gallop', 'locomotion', 26, true, (f) => ({ ...quad(f, 26, 58, 44, 0.42, -46 + 8 * Math.abs(S(f, 26, 0.25)), 60), ppitch: 3 * S(f, 26), bend: 60 + 6 * S(f, 26), mouth: 0.4, snarl: 0.7, brow: -0.8, ear: -0.8, tp: 12, tw: 4, ts: 0.35 }), { groundSpeed: 8.5 }),
  C('turn', 'Turn — shoulder-led pivot', 'locomotion', 36, false, (f) => K(f, [[0, {}], [8, { hy: 36, twist: 14 }, 'outQuad'], [28, { pyaw: 90, hy: 0, twist: 0, lfx: 26, rfx: -24 }, 'inOutCubic'], [36, { pyaw: 90, lfx: 12, rfx: -10 }]])),
  C('alert', 'Alert — scent and listen', 'ambient', 64, false, (f) => K(f, [[0, {}], [7, { bend: 8, nk: 4, hp: -22, ear: 1, py: -2, mouth: 0.15 }, 'outExpo'], [26, { hy: 28, ear: 1, hp: -18 }], [44, { hy: -26, mouth: 0.3 }], [64, { hy: 0, ear: 0.3, bend: 20, hp: -12, py: -6, mouth: 0.05, nk: 12 }]])),
  C('ready', 'Ready — braced guard', 'combat', 70, true, (f) => ({ py: -26 + 1.5 * S(f, 70), bend: 30, nk: 14, hp: -16, lfx: 30, rfx: -28, lfz: 32, rfz: 32, lhx: 50 + 4 * S(f, 70), lhy: -34, lhz: 40, rhx: 46, rhy: -28, rhz: 40, cl: 1, brow: -0.7, snarl: 0.7, mouth: 0.25, ear: -0.4, tw: 10, wp: 40 })),
  C('attack_claw', 'Basic attack — rending claw', 'combat', 40, false, (f) => K(f, [[0, {}], [10, { lhx: -26, lhy: 36, lhz: 70, bend: 10, twist: 26, py: -22, lfx: 34, rfx: -34, hp: -20, mouth: 0.5, brow: -0.8, cl: 0, ear: -0.8 }, 'inOutQuad'], [15, { lhx: 90, lhy: -26, lhz: -14, bend: 38, twist: -30, ppitch: 10, py: -14, lfx: 44, rfx: -30, cl: 1, snarl: 1 }, 'inExpo'], [24, { lhx: 80, lhy: -56, lhz: -26, twist: -38, bend: 42 }, 'outCubic'], [40, {}, 'inOutCubic']]), { contacts: [{ frame: 15, type: 'hit', socket: 'fx_claw_l' }] }),
  C('attack_bite', 'Secondary attack — snapping bite', 'combat', 46, false, (f) => K(f, [[0, {}], [12, { bend: 8, nk: 0, hp: -14, py: -24, px: -12, mouth: 1, snarl: 1, ear: -1, lhx: 30, rhx: 30, lhy: -50, rhy: -50, lfx: 30, rfx: -30 }, 'inOutQuad'], [18, { bend: 48, nk: 30, hp: 14, px: 38, py: -20, mouth: 1, ppitch: 10, lfx: 50, rfx: -24 }, 'inExpo'], [21, { mouth: 0.02, hp: 18, px: 42 }, 'inCubic'], [32, { mouth: 0.2, px: 28 }, 'outCubic'], [46, {}, 'inOutCubic']]), { contacts: [{ frame: 21, type: 'hit', socket: 'fx_mouth' }] }),
  C('attack_pounce', 'Heavy attack — chain-slam pounce', 'combat', 66, false, (f) => K(f, [[0, { wp: 10 }], [18, { rhx: -10, rhy: 70, rhz: 40, wp: 140, bend: 4, py: -34, lfx: 30, rfx: -34, hp: -10, mouth: 0.4, ear: -0.9, snarl: 1 }, 'inOutQuad'], [26, { wp: 100, px: 26, py: 40, rhx: 60, rhy: 40, bend: 26, lfy: 30, rfy: 30, lfp: 30, rfp: 30 }, 'inExpo'], [32, { wp: -70, rhx: 96, rhy: -66, bend: 48, px: 60, py: -40, lfy: 5, rfy: 5, lfx: 56, rfx: 10, lhx: 80, lhy: -54, ppitch: 14, mouth: 0.8 }, 'inCubic'], [48, { wp: -60, bend: 44 }], [66, { wp: 10, px: 0, py: -6, rhx: 8, rhy: -88, lhx: 8, lhy: -88, bend: 20, lfx: 12, rfx: -10, ppitch: 4, mouth: 0.05, snarl: 0 }, 'inOutCubic']]), { weapon: 'optional', contacts: [{ frame: 32, type: 'weapon', socket: 'weapon_tip', note: 'chain weight impact' }] }),
  C('dodge', 'Dodge — twisting leap aside', 'combat', 30, false, (f) => K(f, [[0, {}], [6, { py: -24, bend: 30, lfz: 34, rfz: 34 }, 'outQuad'], [12, { pz: 56, py: 6, lfy: 26, rfy: 26, lean: 18, proll: 10, twist: -24, lhx: 40, rhx: -10, lhy: -40, rhy: -30, hy: -20 }, 'outExpo'], [20, { pz: 56, py: -14, lfy: 5, rfy: 5 }, 'inQuad'], [30, {}, 'inOutCubic']])),
  C('defend', 'Defense — arm-guard brace', 'combat', 40, true, (f) => ({ py: -20, bend: 34, nk: 14, hp: -4, lfx: 26, rfx: -24, lfz: 32, rfz: 32, lhx: 52, lhy: 18, lhz: 8, rhx: 52, rhy: 12, rhz: 8, lel: 8, rel: 8, cl: 1, brow: -0.7, snarl: 0.6, ear: -0.8, eye: 0.7, twist: 2 * S(f, 20) })),
  C('hit', 'Hit reaction — staggered snarl', 'reaction', 28, false, (f) => K(f, [[0, {}], [4, { px: -24, ppitch: -12, bend: 6, hp: -30, mouth: 0.8, eye: 0.4, brow: 0.5, ear: -1, lhx: -20, rhx: -10, lhy: -60, rhy: -60, tw: 20, tp: 10 }, 'outExpo'], [14, { px: -14, ppitch: -6, mouth: 0.4 }], [28, {}, 'inOutCubic']])),
  C('injured', 'Injured — limping guard', 'reaction', 80, true, (f) => ({ bend: 36, nk: 18, hp: 6, py: -18 + 2 * S(f, 40), pz: 6 * S(f, 80), lfx: 6, rfx: -20 + 6 * S(f, 80), rfp: 14, lhx: 28, lhy: -70, rhx: 26, rhy: -28, rhz: 18, eye: 0.55, brow: 0.6, mouth: 0.3, ear: -0.8, snarl: 0.4, tp: -40, tw: 2 })),
  C('ability_regen', 'Ability — rapid regeneration', 'ability', 100, false, (f) => K(f, [[0, {}], [14, { py: -22, bend: 38, nk: 16, hp: 4, lhx: 24, lhy: -20, lhz: 12, rhx: 30, rhy: -26, rhz: 14, eye: 0.5, mouth: 0.4, brow: 0.6, ear: -0.8 }, 'inOutQuad'], [64, { bend: 36, mouth: 0.5, py: -22 }, 'linear'], [84, { py: -4, bend: 12, hp: -26, lhx: 4, lhy: -50, lhz: 70, rhx: 4, rhy: -50, rhz: 70, mouth: 0.9, eye: 1, brow: -0.3, ear: 0.8 }, 'outCubic'], [100, {}, 'inOutCubic']])),
  C('ability_claws', 'Ability — claw assault', 'ability', 96, false, (f) => {
    const hit = (f - 18) / 14, ph = hit >= 0 ? Math.floor(hit) : -1;
    const base = K(f, [[0, {}], [16, { py: -24, bend: 34, lfx: 34, rfx: -34, lfz: 34, rfz: 34, lhx: 30, rhx: 30, lhy: -40, rhy: -40, snarl: 1, brow: -0.9, ear: -0.9, mouth: 0.4 }, 'inOutQuad'], [86, {}, 'inOutCubic']]);
    if (f < 18 || f > 80) return base;
    const k = ((f - 18) % 14) / 14, e = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7, side = ph % 2 ? 1 : -1;
    const sw = Math.sin(Math.min(1, k / 0.35) * Math.PI * 0.5) * (k < 0.35 ? 1 : 1 - (k - 0.35) * 0.6);
    return { ...base, bend: 40 + 6 * e, px: 6 * ph, twist: side * 30 * sw, lhx: 70 * sw + 10, lhy: -10 - 40 * (1 - sw) + side * 10, lhz: 20 - side * 40 * sw + 20, rhx: 70 * (1 - sw) + 10, rhy: -10 - 40 * sw, rhz: 20 + side * 40 * sw + 20, cl: 1, snarl: 1 };
  }),
  C('ability_guard', 'Ability — protective transformation', 'ability', 120, false, (f) => K(f, [[0, {}], [20, { py: -30, bend: 40, lhx: 40, rhx: 40, lhy: -50, rhy: -50, lhz: 20, rhz: 20, hp: 0, eye: 0.6, mouth: 0.1, brow: -0.8 }, 'inOutQuad'], [46, { py: 16, bend: -6, nk: -2, hp: -40, lhx: -4, rhx: -4, lhy: 36, rhy: 36, lhz: 124, rhz: 124, mouth: 1, eye: 0.5, ear: 0.9, tp: 20, lsh: 8, rsh: 8, lfz: 34, rfz: 34 }, 'outExpo'], [96, { py: 14, mouth: 0.9, lhz: 120, rhz: 120 }, 'linear'], [120, {}, 'inOutCubic']])),
  C('victory', 'Victory — moon howl', 'emote', 100, true, (f) => K(f, [[0, {}], [18, { bend: -6, nk: -8, hp: -44, mouth: 1, eye: 0.4, ear: 0.6, lhx: -6, rhx: -6, lhy: 0, rhy: 0, lhz: 80, rhz: 80, tp: 10 }, 'outCubic'], [72, { mouth: 0.8, hp: -46 }, 'linear'], [100, {}, 'inOutCubic']])),
  C('defeat', 'Defeat — collapse to one knee', 'reaction', 80, false, (f) => K(f, [[0, {}], [16, { py: -36, bend: 40, hp: 12, eye: 0.4, mouth: 0.3, ear: -1 }, 'outQuad'], [44, { py: -72, bend: 46, ppitch: 14, lfx: 30, rfx: -40, rfy: 22, rfp: 60, lhx: 50, lhy: -76, rhx: 36, rhy: -70, hp: 22, eye: 0.15 }, 'inQuad'], [80, { py: -76, eye: 0.08 }, 'outCubic']])),
];
void RT;
