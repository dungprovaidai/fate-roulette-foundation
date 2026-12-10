import { K, clip, standardClips, type Style } from '../../../motion/clips';
import type { Clip } from '../../../core/types';

export const REST = { rhx: 0.22, rhy: -0.75, rhz: 0.12, lhx: 0.2, lhy: -0.9, lhz: 0.03, wp: 1.45, wy: 0.04, rgrip: 0.9, lgrip: 0.3, headPitch: -0.02, rfy: 0.1, lfy: 0.1 };
const A = { rhx: 0.2, rhy: -0.3, rhz: 0.62, wp: 0.05, wy: 0.12, ltw: 1, rgrip: 1, lgrip: 1, crouch: 9, rfz: 14, lfz: -14, chestYaw: -0.3, pelvisYaw: -0.2, lean: 0.05, headYaw: 0.15 };

const style: Style = {
  breath: 1.1, shift: 1.4, look: 1.3,
  walk: { period: 0.8, stride: 50, lift: 9, sf: 0.58, crouch: 3, sway: 1.5, arm: 0.45, armUp: 0, lean: 0.05, twist: 0.18, roll: 0.03 },
  run: { period: 0.5, stride: 104, lift: 26, sf: 0.34, crouch: 8, sway: 1.2, arm: 0.65, armUp: 0.15, lean: 0.3, twist: 0.3, roll: 0.03, air: 7 },
  ready: { ...A, rhy: -0.4, headYaw: 0 },
  alert: { crouch: 6, rhx: 0.3, rhy: -0.5, rhz: 0.4, wp: 1.0, ltw: 0.7, lgrip: 1, lean: 0.06, lfz: -5 },
  injured: { crouch: 6, lean: 0.12, chestLean: 0.16, headPitch: 0.15, lhx: 0.0, lhy: -0.4, lhz: 0.3, wp: 1.5, rgrip: 0.8 },
  victory: { rhx: 0.35, rhy: 0.7, rhz: 0.2, wp: 1.5, rgrip: 1, lhx: 0.3, lhy: -0.7, lhz: 0.2 },
};

export function nezhaClips(): Record<string, Clip> {
  const list: Clip[] = standardClips(style);

  list.push(clip('attack', 'Spear Thrust', 1.0, [
    K(0.24, { ...A, rhz: 0.12, rhy: -0.25, rz: -6, chestYaw: -0.55, pelvisYaw: -0.35, crouch: 12, lean: -0.05, wp: 0.06, rfz: 6, lfz: -16 }, 'out'),
    K(0.38, { ...A, rhz: 0.98, rhy: -0.05, rhx: 0.15, wp: 0.02, wy: 0.02, rz: 18, rfz: 36, lfz: -28, crouch: 26, lean: 0.2, chestYaw: 0.25, pelvisYaw: 0.1, headYaw: -0.1 }, 'snap'),
    K(0.6, { ...A, rhz: 0.96, rhy: -0.05, wp: 0.03, rz: 19, rfz: 36, lfz: -28, crouch: 26, lean: 0.21, chestYaw: 0.28 }, 'out'),
  ], { equip: 'primary', expr: 'confident', contacts: [{ t: 0.38, kind: 'hit', label: 'spear thrust' }], tags: ['attack'] }));

  list.push(clip('attack2', 'Fire-ring Cut', 0.95, [
    K(0.26, { chestYaw: -0.9, pelvisYaw: -0.4, lean: -0.05, rz: -4, crouch: 8, rhx: 0.8, rhy: 0.4, rhz: -0.1, wp: 0.3, wy: -0.6, rgrip: 1, rfz: 6, lfz: -9, headYaw: 0.4, lhx: 0.6, lhy: -0.4 }, 'out'),
    K(0.4, { chestYaw: 1.0, pelvisYaw: 0.5, lean: 0.17, rz: 12, crouch: 14, rfz: 24, lfz: -18, rhx: -0.2, rhy: -0.1, rhz: 0.9, wp: 0.0, wy: 1.0, rgrip: 1, headYaw: -0.4, lhx: 0.7, lhy: -0.2, lhz: -0.2 }, 'snap'),
    K(0.62, { chestYaw: 1.15, pelvisYaw: 0.6, lean: 0.2, rz: 13, crouch: 15, rfz: 25, lfz: -18, rhz: 0.7, wy: 1.5, rhx: -0.35 }, 'out'),
  ], { equip: 'secondary', expr: 'angry', contacts: [{ t: 0.4, kind: 'hit', label: 'ring contact' }], tags: ['attack'] }));

  list.push(clip('heavy', 'Wheel-spin Slam (heavy)', 1.6, [
    K(0.4, { crouch: 20, lean: 0.1, chestYaw: -1.0, pelvisYaw: -0.4, rhx: 0.5, rhy: 0.2, rhz: 0.2, wp: 0.3, wy: -1.2, ltw: 1, rgrip: 1, lgrip: 1, rfz: 6, lfz: -10, headYaw: 0.5, fx1: 0.3 }, 'out'),
    K(0.62, { crouch: 0, air: 20, bodyYaw: 2.4, chestYaw: 0.2, wp: 0.0, wy: 0.1, rhx: 0.2, rhy: 0.0, rhz: 0.9, ltw: 1, rgrip: 1, lgrip: 1, fx1: 1, rfl: 4, lfl: 4 }, 'in'),
    K(0.9, { crouch: 0, air: 24, bodyYaw: 5.4, wp: -0.2, wy: 0.0, rhz: 0.9, ltw: 1, rgrip: 1, lgrip: 1, fx1: 1 }, 'lin'),
    K(1.05, { crouch: 34, air: 0, bodyYaw: Math.PI * 2, lean: 0.35, chestLean: 0.28, rz: 10, rfz: 24, lfz: -20, wp: -1.15, wy: 0.0, rhx: 0.1, rhy: -0.55, rhz: 0.85, ltw: 1, rgrip: 1, lgrip: 1, fx1: 0.8, headPitch: 0.15 }, 'snap'),
    K(1.4, { crouch: 12, lean: 0.12, rz: 5, wp: -0.6, ltw: 0.6, fx1: 0 }, 'io'),
  ], { equip: 'primary', expr: 'angry', contacts: [{ t: 1.05, kind: 'hit', label: 'spear slam' }], tags: ['attack', 'heavy'] }));

  list.push(clip('dodge', 'Wheel Slip (dodge)', 0.8, [
    K(0.1, { crouch: 12, lean: 0.1, fx1: 0.6 }, 'out'),
    K(0.3, { tx: -62, crouch: 16, lean: -0.22, roll: 0.15, fx1: 1, rfl: 5, lfl: 5, rfz: 8, lfz: -8, fx2: 0.5, rhy: -0.3, lhy: -0.3 }, 'snap'),
    K(0.55, { tx: -70, crouch: 10, lean: -0.08, fx1: 0.8, fx2: 0.2 }, 'out'),
    K(0.8, { tx: -70, crouch: 3, fx1: 0 }, 'io'),
  ], { expr: 'confident', tags: ['evade', 'hold'] }));

  list.push(clip('defend', 'Spear-spin Guard', 1.5, [
    K(0.14, { rhx: 0.12, rhy: 0.3, rhz: 0.6, wp: 1.0, ltw: 1, rgrip: 1, lgrip: 1, crouch: 9, lean: 0.06, fx2: 1, rfz: 8, lfz: -8 }, 'snap'),
    K(1.2, { rhx: 0.12, rhy: 0.3, rhz: 0.6, wp: 1.0, ltw: 1, rgrip: 1, lgrip: 1, crouch: 10, lean: 0.08, fx2: 1, rfz: 8, lfz: -8 }, 'io'),
  ], { equip: 'primary', expr: 'angry', tags: ['defense'], proc: (t, d, p) => { if (t > 0.18 && t < 1.2) { p.wp = Math.sin(t * 15) * 1.45; p.wy = Math.cos(t * 15) * 0.7; } } }));

  list.push(clip('switch-weapon', 'Weapon Switch (spear → fire ring)', 1.5, [
    K(0.25, { rhx: 0.3, rhy: 0.1, rhz: 0.7, wp: 0.5, ltw: 0.5, rgrip: 1, crouch: 5 }, 'out'),
    K(0.55, { rhx: 0.35, rhy: 0.85, rhz: 0.15, wp: 1.55, ltw: 0, rgrip: 0.4, crouch: 8, headPitch: -0.2, fx2: 0.5 }, 'out'),
    K(0.85, { rhx: 0.4, rhy: 0.7, rhz: 0.2, wp: 1.2, rgrip: 1, crouch: 6, fx2: 0.3 }, 'io'),
    K(1.15, { rhx: 0.35, rhy: -0.1, rhz: 0.8, wp: 0.1, wy: 0.3, rgrip: 1, crouch: 10, chestYaw: -0.2 }, 'snap'),
  ], { equipAt: (t) => (t < 0.66 ? 'primary' : 'secondary'), expr: 'confident', contacts: [{ t: 0.66, kind: 'draw', label: 'weapon swap' }], tags: ['switch'] }));

  list.push(clip('fire-wheel', 'Fire-wheel Movement', 3.2, [
    K(0.3, { crouch: 14, lean: 0.1, fx1: 1, rfl: 5.5, lfl: 5.5, rhx: 0.4, rhy: -0.2, rhz: 0.2, wp: 0.8 }, 'out'),
    K(0.7, { tx: 20, crouch: 20, lean: 0.28, fx1: 1, rfl: 5.5, lfl: 5.5, rfz: 12, lfz: -10, rhx: 0.5, rhy: -0.1, rhz: -0.2, wp: 0.55, lhx: 0.7, lhy: 0.1, lhz: -0.1, fx2: 0.2 }, 'in'),
    K(1.9, { tx: 150, crouch: 22, lean: 0.34, fx1: 1, rfl: 5.5, lfl: 5.5, rfz: 14, lfz: -10, rhx: 0.5, rhy: -0.1, rhz: -0.25, wp: 0.5, lhx: 0.8, lhy: 0.15, lhz: -0.2, roll: 0.05 }, 'lin'),
    K(2.4, { tx: 190, crouch: 26, lean: -0.15, chestLean: -0.1, fx1: 0.9, rfl: 5.5, lfl: 5.5, rfz: 18, lfz: -4, rhz: 0.3, wp: 1.0 }, 'out'),
    K(3.0, { tx: 194, crouch: 6, lean: 0, fx1: 0, rfl: 0, lfl: 0, rfz: 0, lfz: 0, rhx: 0.22, rhy: -0.75, rhz: 0.12, wp: 1.45, lhx: 0.2, lhy: -0.9, lhz: 0.03 }, 'io'),
  ], { equip: 'primary', expr: 'signature', tags: ['ability', 'hold'], rootSpeed: 0, contacts: [{ t: 0.7, kind: 'cast', label: 'wheels ignite' }, { t: 2.4, kind: 'land', label: 'brake' }] }));

  const thrust = (rz: number, yaw: number) => ({ ...A, rhz: 0.98, rhy: -0.05, wp: 0.02, rz, rfz: 34, lfz: -26, crouch: 26, lean: 0.2, chestYaw: yaw, ltw: 1 });
  list.push(clip('spear-strike', 'Divine Spear Strikes', 2.8, [
    K(0.25, { ...A, rhz: 0.1, rz: -6, chestYaw: -0.6, crouch: 14 }, 'out'),
    K(0.4, thrust(16, 0.25), 'snap'), K(0.58, { ...thrust(17, 0.28) }, 'out'),
    K(0.8, { ...A, rhy: 0.4, rhz: 0.5, wp: 1.1, rz: 0, chestYaw: -0.4, crouch: 10, fx1: 0.6 }, 'out'),
    K(0.98, { ...A, rhy: -0.3, rhz: 0.9, wp: -0.6, rz: 14, rfz: 30, lfz: -24, crouch: 28, lean: 0.3, chestYaw: 0.5, fx1: 0.6 }, 'snap'),
    K(1.3, { ...A, rhy: 0.1, rhz: 0.2, wp: 0.0, rz: -4, chestYaw: -0.8, crouch: 16, fx1: 0.3 }, 'out'),
    K(1.62, { ...thrust(22, 0.5), air: 6, rfz: 42, lfz: -30 }, 'snap'), K(1.9, { ...thrust(23, 0.52), air: 0, rfz: 42, lfz: -30 }, 'out'),
    K(2.4, { ...A, wp: 0.5, crouch: 8 }, 'io'),
  ], { equip: 'primary', expr: 'signature', tags: ['ability'], contacts: [{ t: 0.4, kind: 'hit', label: 'strike 1' }, { t: 0.98, kind: 'hit', label: 'strike 2' }, { t: 1.62, kind: 'hit', label: 'strike 3' }] }));

  list.push(clip('ribbon-control', 'Celestial Ribbon Control', 3.0, [
    K(0.4, { rhx: 0.7, rhy: 0.2, rhz: 0.3, lhx: 0.7, lhy: 0.2, lhz: 0.3, rgrip: 0.2, lgrip: 0.2, fx2: 0.8, crouch: 6, chestLean: -0.08, headPitch: -0.08 }, 'out'),
    K(1.0, { rhx: 1.0, rhy: 0.45, rhz: 0.35, lhx: 0.6, lhy: -0.1, lhz: 0.75, rgrip: 0, lgrip: 0.2, fx2: 1, crouch: 8, chestYaw: -0.3, headYaw: 0.3 }, 'io'),
    K(1.9, { rhx: 0.6, rhy: -0.1, rhz: 0.75, lhx: 1.0, lhy: 0.45, lhz: 0.35, rgrip: 0.2, lgrip: 0, fx2: 1, crouch: 8, chestYaw: 0.3, headYaw: -0.3 }, 'io'),
    K(2.5, { rhx: 0.9, rhy: 0.35, rhz: 0.4, lhx: 0.9, lhy: 0.35, lhz: 0.4, rgrip: 0, lgrip: 0, fx2: 1, crouch: 6, chestLean: -0.12 }, 'io'),
  ], { equip: 'none', expr: 'signature', tags: ['ability'], proc: (t, d, p) => { p.rhy += Math.sin(t * 6) * 0.07; p.lhy += Math.sin(t * 6 + 3) * 0.07; }, contacts: [{ t: 1.0, kind: 'cast', label: 'ribbons seized' }] }));

  const out: Record<string, Clip> = {};
  for (const c of list) out[c.id] = c;
  return out;
}
export const NZ_CLIP_ORDER = ['idle', 'breathe', 'walk', 'run', 'turn', 'alert', 'ready', 'attack', 'attack2', 'heavy', 'dodge', 'defend', 'hit', 'injured', 'switch-weapon', 'fire-wheel', 'spear-strike', 'ribbon-control', 'victory', 'defeat'];
