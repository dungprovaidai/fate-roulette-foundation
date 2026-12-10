import { K, clip, standardClips, type Style } from '../../../motion/clips';
import type { Clip } from '../../../core/types';

export const REST = { rhx: 0.22, rhy: -0.88, rhz: 0.06, lhx: 0.2, lhy: -0.9, lhz: 0.03, headPitch: 0.02, wp: -0.6, wy: 0.1, rgrip: 0.8, lgrip: 0.35, rfy: 0.15, lfy: 0.15, rfx: 0, lfx: 0 };

const aimBase = { rhx: 0.22, rhy: 0.12, rhz: 0.86, wp: 0.12, wy: 0.04, ltw: 1, rgrip: 1, lgrip: 1, chestYaw: -0.22, pelvisYaw: -0.15, rfz: 12, lfz: -12, crouch: 6, lean: 0.05, headYaw: 0.1, headPitch: -0.02 };

const style: Style = {
  breath: 1.2, shift: 1.0, look: 0.8,
  walk: { period: 1.1, stride: 66, lift: 9, sf: 0.62, crouch: 4, sway: 2.8, arm: 0.3, armUp: 0, lean: 0.04, twist: 0.16, roll: 0.03 },
  run: { period: 0.62, stride: 124, lift: 30, sf: 0.38, crouch: 12, sway: 1.8, arm: 0.45, armUp: 0.12, lean: 0.28, twist: 0.26, roll: 0.035, air: 6 },
  ready: { ...aimBase, rhy: -0.3, rhz: 0.6, wp: -0.2, headYaw: 0 },
  alert: { crouch: 6, rhx: 0.25, rhy: -0.4, rhz: 0.5, lhx: 0.3, lhy: -0.5, lhz: 0.4, wp: -0.25, ltw: 0.8, rgrip: 1, lgrip: 1, lean: 0.05 },
  injured: { crouch: 7, lean: 0.12, chestLean: 0.15, headPitch: 0.12, lhx: -0.05, lhy: -0.4, lhz: 0.35, rhy: -0.95, wp: -1.1, lfz: -3 },
  victory: { rhx: 0.3, rhy: 0.55, rhz: 0.3, wp: 1.3, rgrip: 1, lhx: 0.25, lhy: -0.5, lhz: 0.2 },
};

export function vanHelsingClips(): Record<string, Clip> {
  const list: Clip[] = standardClips(style);
  const A = aimBase;

  list.push(clip('attack', 'Crossbow Shot', 1.1, [
    K(0.22, { ...A, rhy: 0.0, rhz: 0.7, wp: -0.3, crouch: 4 }, 'out'),
    K(0.38, { ...A }, 'out'),
    K(0.44, { ...A, wp: 0.34, rz: -4, chestLean: -0.06, crouch: 8, rhz: 0.8, headPitch: -0.06 }, 'snap'),
    K(0.62, { ...A, wp: 0.2, rz: -1, rhz: 0.84, rwr: 0.3 }, 'out'),
    K(0.82, { ...A, wp: -0.1, rhz: 0.7, rhy: 0.0, rwr: 0 }, 'io'),
  ], { equip: 'primary', expr: 'confident', contacts: [{ t: 0.44, kind: 'release', label: 'bolt released' }], tags: ['attack'] }));

  list.push(clip('attack2', 'Stake-blade Slash', 1.0, [
    K(0.28, { chestYaw: -0.8, pelvisYaw: -0.4, lean: -0.06, rz: -4, crouch: 5, rhx: 0.7, rhy: 0.55, rhz: -0.1, wp: 1.2, wy: -0.5, rgrip: 1, lhx: 0.55, lhy: -0.35, lhz: -0.1, rfz: 6, lfz: -8, headYaw: 0.4 }, 'out'),
    K(0.42, { chestYaw: 0.9, pelvisYaw: 0.5, lean: 0.2, rz: 12, crouch: 13, rfz: 26, lfz: -17, rhx: -0.1, rhy: -0.15, rhz: 0.95, wp: -0.35, wy: 0.9, rgrip: 1, lhx: 0.75, lhy: -0.2, lhz: -0.3, headYaw: -0.45 }, 'snap'),
    K(0.66, { chestYaw: 1.05, pelvisYaw: 0.55, lean: 0.22, rz: 14, crouch: 14, rfz: 27, lfz: -17, rhx: -0.3, rhy: -0.3, rhz: 0.72, wp: -0.5, wy: 1.45, lhx: 0.8, lhy: -0.15, headYaw: -0.5 }, 'out'),
  ], { equip: 'secondary', expr: 'angry', contacts: [{ t: 0.42, kind: 'hit', label: 'blade contact' }], tags: ['attack'] }));

  list.push(clip('heavy', 'Stake Plunge (heavy)', 1.5, [
    K(0.5, { chestLean: -0.2, lean: -0.12, rz: -6, crouch: 3, rhx: 0.12, rhy: 0.95, rhz: 0.08, wp: 1.5, wy: 0, rgrip: 1, ltw: 1, lgrip: 1, headPitch: -0.15, rfz: 3, lfz: -7 }, 'out'),
    K(0.7, { chestLean: 0.35, lean: 0.4, rz: 20, crouch: 34, rhx: 0.1, rhy: -0.55, rhz: 0.8, wp: -1.2, wy: 0, rgrip: 1, ltw: 1, lgrip: 1, headPitch: 0.2, rfz: 30, lfz: -26 }, 'snap'),
    K(0.95, { chestLean: 0.38, lean: 0.42, rz: 21, crouch: 36, rhy: -0.6, rhz: 0.8, wp: -1.25, rgrip: 1, ltw: 1, lgrip: 1, rfz: 30, lfz: -26 }, 'out'),
    K(1.3, { chestLean: 0.15, lean: 0.15, crouch: 12, rhy: -0.4, wp: -0.8, ltw: 0.5, rfz: 18, lfz: -12 }, 'io'),
  ], { equip: 'secondary', expr: 'angry', contacts: [{ t: 0.7, kind: 'hit', label: 'stake driven' }], tags: ['attack', 'heavy'] }));

  list.push(clip('dodge', 'Combat Roll Sidestep', 0.9, [
    K(0.14, { crouch: 20, lean: 0.25, chestLean: 0.2, rhy: -0.5, lhy: -0.5, headPitch: 0.15 }, 'out'),
    K(0.4, { tx: 40, crouch: 44, lean: 0.45, chestLean: 0.3, roll: 0.25, bodyYaw: 0.5, air: 6, rhy: -0.3, lhy: -0.3, rfz: 15, lfz: -10, lfl: 9, rfl: 9 }, 'snap'),
    K(0.62, { tx: 62, crouch: 26, lean: 0.25, chestLean: 0.15, roll: 0.1, bodyYaw: 0.15 }, 'out'),
    K(0.9, { tx: 62, crouch: 8, lean: 0.05 }, 'io'),
  ], { expr: 'confident', tags: ['evade', 'hold'] }));

  list.push(clip('defend', 'Crossbow Guard', 1.4, [
    K(0.15, { rhx: 0.0, rhy: 0.1, rhz: 0.75, wp: 0.05, wy: 1.5, ltw: 1, rgrip: 1, lgrip: 1, crouch: 11, lean: 0.12, chestLean: 0.12, headPitch: 0.1, rfz: 10, lfz: -10, rx: -1 }, 'snap'),
    K(0.8, { rhx: 0.0, rhy: 0.1, rhz: 0.78, wp: 0.05, wy: 1.5, ltw: 1, rgrip: 1, lgrip: 1, crouch: 12, lean: 0.14, chestLean: 0.13, headPitch: 0.12, rfz: 10, lfz: -10, rx: -1 }, 'io'),
    K(1.0, { rhx: 0.0, rhy: 0.1, rhz: 0.78, wp: 0.05, wy: 1.5, ltw: 1, rgrip: 1, lgrip: 1, crouch: 12, lean: 0.14, chestLean: 0.13, rfz: 10, lfz: -10, rx: -1 }, 'io'),
  ], { equip: 'primary', expr: 'angry', tags: ['defense'] }));

  list.push(clip('switch-weapon', 'Tactical Weapon Switch', 1.8, [
    K(0.3, { rhx: 0.5, rhy: 0.1, rhz: 0.6, wp: 0.3, ltw: 1, crouch: 5, rgrip: 1 }, 'out'),
    K(0.62, { rhx: 0.55, rhy: 0.55, rhz: -0.75, wp: 0.9, wy: 3.0, ltw: 0, lhx: 0.5, lhy: 0.2, lhz: 0.2, crouch: 8, chestLean: -0.1, chestYaw: -0.3, rgrip: 0.6, headYaw: 0.5 }, 'out'),
    K(0.9, { rhx: 0.6, rhy: 0.6, rhz: -0.6, wp: 1.0, wy: 3.0, ltw: 0, lhx: 0.4, lhy: 0.2, lhz: 0.3, crouch: 8, rgrip: 0.2, chestYaw: -0.3, lgrip: 1 }, 'io'),
    K(1.2, { rhx: 0.3, rhy: 0.2, rhz: 0.55, wp: 0.5, wy: 0.2, ltw: 0, rgrip: 1, crouch: 10, chestYaw: 0.2, rfz: 10, lfz: -9, lean: 0.06 }, 'snap'),
    K(1.5, { rhx: 0.2, rhy: -0.1, rhz: 0.75, wp: 0.0, wy: 0.1, ltw: 0, rgrip: 1, crouch: 8, chestYaw: -0.1, rfz: 12, lfz: -10 }, 'back'),
  ], { equipAt: (t) => (t < 0.76 ? 'primary' : 'secondary'), expr: 'confident', contacts: [{ t: 0.76, kind: 'draw', label: 'weapon swap' }], tags: ['switch', 'ability'] }));

  list.push(clip('holy-shot', 'Consecrated Volley', 2.4, [
    K(0.3, { ...A }, 'out'),
    K(0.5, { ...A, wp: 0.36, rz: -4, crouch: 9, chestLean: -0.06 }, 'snap'),
    K(0.66, { ...A }, 'out'),
    K(0.9, { ...A, wp: 0.36, rz: -4, crouch: 9, chestLean: -0.06 }, 'snap'),
    K(1.06, { ...A }, 'out'),
    K(1.3, { ...A, wp: 0.4, rz: -5, crouch: 10, chestLean: -0.08 }, 'snap'),
    K(1.7, { ...A, wp: 0.15, rwr: 0.3 }, 'io'),
  ], { equip: 'primary', expr: 'angry', contacts: [{ t: 0.5, kind: 'release', label: 'bolt 1' }, { t: 0.9, kind: 'release', label: 'bolt 2' }, { t: 1.3, kind: 'release', label: 'bolt 3' }], tags: ['ability'] }));

  list.push(clip('ward', 'Anti-Vampire Ward', 2.6, [
    K(0.4, { crouch: 26, lean: 0.2, chestLean: 0.15, rfz: 16, lfz: -14, lfl: 3, rhx: 0.2, rhy: -0.2, rhz: 0.6, wp: -0.6, rgrip: 1, headPitch: 0.1 }, 'out'),
    K(0.8, { crouch: 40, lean: 0.3, chestLean: 0.22, rfz: 18, lfz: -22, lfl: 6, rhx: 0.15, rhy: -0.95, rhz: 0.62, lhx: 0.25, lhy: 0.15, lhz: 0.2, wp: -1.0, rgrip: 0, lgrip: 0.2, headPitch: 0.15 }, 'snap'),
    K(1.4, { crouch: 40, lean: 0.3, chestLean: 0.2, rfz: 18, lfz: -22, lfl: 6, rhx: 0.15, rhy: -0.95, rhz: 0.62, lhx: 0.3, lhy: 0.55, lhz: 0.3, wp: -1.0, rgrip: 0, lgrip: 0, headPitch: 0.0, fx1: 1 }, 'io'),
    K(2.0, { crouch: 18, lean: 0.1, chestLean: 0.05, rfz: 12, lfz: -10, lhx: 0.4, lhy: 0.7, lhz: 0.2, rhy: -0.5, rhz: 0.4, lgrip: 0, fx1: 1 }, 'io'),
  ], { equip: 'none', expr: 'angry', contacts: [{ t: 0.8, kind: 'cast', label: 'ward planted' }], tags: ['ability'] }));

  list.push(clip('reload', 'Reload (drum crank)', 1.6, [
    K(0.25, { ...A, wp: 0.5, rhz: 0.6, rhy: -0.15, crouch: 5 }, 'out'),
    K(0.5, { ...A, wp: 0.55, rhz: 0.6, rhy: -0.15, lhx: 0.2, lhy: 0.0, lhz: 0.5, ltw: 0.1, lgrip: 0.4 }, 'io'),
    K(0.7, { ...A, wp: 0.55, rhz: 0.6, rhy: -0.15, lhx: 0.1, lhy: 0.0, lhz: 0.5, ltw: 0.1, lgrip: 0.4, lwr: 1.5 }, 'in'),
    K(0.95, { ...A, wp: 0.45, ltw: 1, lwr: 0 }, 'snap'),
    K(1.2, { ...A, wp: 0.12, ltw: 1 }, 'io'),
  ], { equip: 'primary', expr: 'neutral', tags: ['extra'] }));

  const out: Record<string, Clip> = {};
  for (const c of list) out[c.id] = c;
  return out;
}
export const VH_CLIP_ORDER = ['idle', 'breathe', 'walk', 'run', 'turn', 'alert', 'ready', 'attack', 'attack2', 'heavy', 'dodge', 'defend', 'hit', 'injured', 'reload', 'switch-weapon', 'holy-shot', 'ward', 'victory', 'defeat'];
