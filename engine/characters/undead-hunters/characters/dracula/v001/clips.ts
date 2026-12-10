import { K, clip, standardClips, type Style } from '../../../motion/clips';
import type { Clip } from '../../../core/types';

export const REST = { rhx: 0.2, rhy: -0.9, rhz: 0.02, lhx: 0.2, lhy: -0.9, lhz: 0.02, headPitch: -0.03, chestLean: -0.02, wp: -1.42, wy: 0.12, rgrip: 0.55, rfy: 0.2, lfy: 0.2, rfx: -0.5, lfx: -0.5 };

const style: Style = {
  breath: 1, shift: 1.2, look: 1,
  walk: { period: 1.3, stride: 58, lift: 8, sf: 0.64, crouch: 2.5, sway: 2.2, arm: 0.2, armUp: 0, lean: 0.02, twist: 0.12, roll: 0.025 },
  run: { period: 0.68, stride: 120, lift: 30, sf: 0.37, crouch: 10, sway: 1.4, arm: 0.5, armUp: 0.1, lean: 0.3, twist: 0.26, roll: 0.03, air: 6 },
  ready: { crouch: 5, rfz: 9, lfz: -11, lfx: 2, lean: 0.04, chestYaw: -0.15, headPitch: 0.05, rhx: 0.25, rhy: -0.35, rhz: 0.6, lhx: 0.35, lhy: -0.45, lhz: 0.25, wp: 0.3, wy: 0.15, rgrip: 0.9 },
  alert: { crouch: 3, rhx: 0.3, rhy: -0.6, rhz: 0.3, lhx: 0.3, lhy: -0.6, lhz: 0.3, lfz: -4, headPitch: 0.04, wp: -0.4 },
  injured: { crouch: 8, lean: 0.12, chestLean: 0.15, headPitch: 0.14, lhx: -0.1, lhy: -0.35, lhz: 0.4, rhx: 0.3, rhy: -0.95, lfz: -3, rgrip: 0.8 },
  victory: { rhx: 0.25, rhy: 0.35, rhz: 0.5, wp: 0.95, wy: 0.1, rgrip: 1, lhx: 0.3, lhy: -0.35, lhz: 0.45 },
};

export function draculaClips(): Record<string, Clip> {
  const list: Clip[] = standardClips(style);

  // ---- basic attack: cane strike (anticipation → weight transfer → contact → follow-through → recovery)
  list.push(clip('attack', 'Cane Strike', 1.05, [
    K(0.3, { chestYaw: -0.7, pelvisYaw: -0.3, lean: -0.07, rz: -4, crouch: 5, rhx: 0.6, rhy: 0.5, rhz: -0.05, wp: 1.25, wy: -0.4, rgrip: 1, rfz: 5, lfz: -7, lhx: 0.55, lhy: -0.45, lhz: -0.2, headYaw: 0.35 }, 'out'),
    K(0.44, { chestYaw: 0.85, pelvisYaw: 0.45, lean: 0.18, rz: 12, crouch: 12, rfz: 24, lfz: -17, rhx: -0.1, rhy: -0.05, rhz: 0.92, wp: -0.1, wy: 0.9, rgrip: 1, lhx: 0.7, lhy: -0.2, lhz: -0.3, headYaw: -0.4, fx1: 0.5 }, 'snap'),
    K(0.66, { chestYaw: 1.0, pelvisYaw: 0.55, lean: 0.2, rz: 14, crouch: 13, rfz: 25, lfz: -17, rhx: -0.3, rhy: -0.15, rhz: 0.72, wp: -0.3, wy: 1.45, rgrip: 1, lhx: 0.75, lhy: -0.15, lhz: -0.35, headYaw: -0.45, fx1: 0.3 }, 'out'),
  ], { equip: 'primary', expr: 'confident', contacts: [{ t: 0.44, kind: 'hit', label: 'cane contact' }], tags: ['attack'] }));

  // ---- secondary attack: blood-claw swipe with left hand
  list.push(clip('attack2', 'Claw Swipe', 0.95, [
    K(0.28, { chestYaw: 0.55, pelvisYaw: 0.25, lean: -0.05, rz: -3, crouch: 4, lhx: 0.85, lhy: 0.55, lhz: -0.15, lgrip: 0, lwr: 0.4, rhx: 0.4, rhy: -0.6, rhz: 0.1, lfz: -4, rfz: 7, headYaw: -0.3 }, 'out'),
    K(0.4, { chestYaw: -0.8, pelvisYaw: -0.4, lean: 0.17, rz: 11, crouch: 11, rfz: 20, lfz: -15, lhx: -0.25, lhy: -0.4, lhz: 0.85, lgrip: 0.05, lwr: -0.3, rhx: 0.7, rhy: -0.4, rhz: -0.3, headYaw: 0.35, fx1: 0.6 }, 'snap'),
    K(0.62, { chestYaw: -1.0, pelvisYaw: -0.5, lean: 0.2, rz: 13, crouch: 12, rfz: 21, lfz: -15, lhx: -0.5, lhy: -0.65, lhz: 0.55, lgrip: 0.25, rhx: 0.8, rhy: -0.35, rhz: -0.35, headYaw: 0.4 }, 'out'),
  ], { equip: 'none', expr: 'angry', contacts: [{ t: 0.4, kind: 'hit', label: 'claw contact' }], tags: ['attack'] }));

  // ---- heavy attack: rapier lunge
  list.push(clip('heavy', 'Rapier Lunge (heavy)', 1.5, [
    K(0.45, { chestYaw: -0.35, pelvisYaw: -0.25, lean: -0.08, rz: -8, crouch: 10, rfz: -2, lfz: -18, lfx: 5, rhx: 0.35, rhy: 0.1, rhz: 0.45, wp: 0.05, wy: -0.15, rgrip: 1, lhx: 0.8, lhy: 0.2, lhz: -0.2, headYaw: 0.25, fx1: 0.3 }, 'out'),
    K(0.62, { chestYaw: -0.1, pelvisYaw: 0, lean: 0.28, rz: 25, crouch: 30, rfz: 40, lfz: -34, lfx: 8, lfl: 0, rhx: 0.05, rhy: 0.08, rhz: 0.99, wp: 0.0, wy: 0.02, rgrip: 1, lhx: 0.95, lhy: 0.2, lhz: -0.5, headPitch: -0.1, fx1: 1 }, 'snap'),
    K(0.84, { lean: 0.3, rz: 27, crouch: 32, rfz: 41, lfz: -34, lfx: 8, rhz: 0.97, wp: 0.03, wy: 0.0, lhx: 1, lhy: 0.15, lhz: -0.6, fx1: 0.8 }, 'out'),
    K(1.2, { lean: 0.1, rz: 10, crouch: 12, rfz: 20, lfz: -16, rhz: 0.7, wp: 0.3, lhx: 0.7, fx1: 0.3 }, 'io'),
  ], { equipAt: () => 'secondary', expr: 'angry', contacts: [{ t: 0.62, kind: 'hit', label: 'rapier thrust' }], tags: ['attack', 'heavy'] }));

  // ---- dodge: mist side-step
  list.push(clip('dodge', 'Mist Sidestep (dodge)', 0.85, [
    K(0.12, { crouch: 12, lean: 0.12, rz: -3, fx1: 0.5, headRoll: 0.1, rhx: 0.5, rhy: -0.5, lhx: 0.5, lhy: -0.5 }, 'out'),
    K(0.3, { tx: -48, crouch: 18, lean: 0.22, roll: -0.18, chestYaw: 0.4, fx1: 1, rfz: -14, lfz: 14, rhx: 0.9, rhy: -0.2, lhx: 0.9, lhy: -0.2, headRoll: 0.1, air: 3 }, 'snap'),
    K(0.52, { tx: -50, crouch: 10, lean: 0.08, roll: -0.08, fx1: 0.7, rhx: 0.5, rhy: -0.6 }, 'out'),
    K(0.85, { tx: 0, crouch: 0 }, 'io'),
  ], { expr: 'confident', tags: ['evade'] }));

  // ---- defend: cape guard
  list.push(clip('defend', 'Cape Guard (defense)', 1.5, [
    K(0.16, { crouch: 10, lean: 0.1, chestLean: 0.15, headPitch: 0.2, rhx: -0.05, rhy: 0.45, rhz: 0.55, lhx: -0.05, lhy: 0.45, lhz: 0.55, rgrip: 0.1, lgrip: 0.1, fx2: 1, fx3: 1, fx4: 1, fx1: 0.5, rfz: 6, lfz: -8, rx: -2 }, 'snap'),
    K(0.7, { crouch: 11, lean: 0.12, chestLean: 0.17, headPitch: 0.22, rhx: -0.1, rhy: 0.5, rhz: 0.6, lhx: -0.1, lhy: 0.5, lhz: 0.6, rgrip: 0.1, lgrip: 0.1, fx2: 1, fx3: 1, fx4: 1, fx1: 0.8, rfz: 6, lfz: -8, rx: -2 }, 'io'),
    K(1.0, { crouch: 11, lean: 0.12, chestLean: 0.17, headPitch: 0.22, rhx: -0.1, rhy: 0.5, rhz: 0.6, lhx: -0.1, lhy: 0.5, lhz: 0.6, rgrip: 0.1, lgrip: 0.1, fx2: 1, fx3: 1, fx4: 1, fx1: 0.6, rfz: 6, lfz: -8, rx: -2 }, 'io'),
  ], { equip: 'none', expr: 'angry', tags: ['defense'] }));

  // ---- extra signature: cape flourish (spin)
  list.push(clip('cape-flourish', 'Cape Flourish', 2.0, [
    K(0.2, { crouch: 6, chestYaw: -0.3, fx1: 0.3, rhx: 0.5, rhy: -0.4, lhx: 0.5, lhy: -0.4 }, 'out'),
    K(0.5, { bodyYaw: 1.2, crouch: 4, fx1: 1, rhx: 1, rhy: 0.2, lhx: 1, lhy: 0.2, chestYaw: 0.2, headPitch: -0.1 }, 'in'),
    K(1.1, { bodyYaw: 4.8, crouch: 2, fx1: 1.3, rhx: 1, rhy: 0.15, lhx: 1, lhy: 0.15, air: 0 }, 'lin'),
    K(1.5, { bodyYaw: Math.PI * 2, crouch: 3, fx1: 0.8 }, 'out'),
  ], { equip: 'none', expr: 'confident', tags: ['signature'] }));

  // ---- weapon switching: cane → blood rapier
  list.push(clip('switch-weapon', 'Weapon Switch (cane → rapier)', 1.7, [
    K(0.3, { rhx: 0.55, rhy: 0.1, rhz: 0.55, wp: 1.0, wy: 0.1, rgrip: 1, lhx: 0.4, lhy: -0.5, lhz: 0.4, crouch: 4, chestYaw: 0.15 }, 'out'),
    K(0.62, { rhx: 0.6, rhy: 0.7, rhz: 0.15, wp: 1.5, wy: 0.0, rwr: 1.2, rgrip: 0.8, lhx: 0.5, lhy: 0.4, lhz: 0.1, crouch: 5, fx1: 0.4 }, 'out'),
    K(0.85, { rhx: 0.4, rhy: 0.1, rhz: 0.7, wp: 0.0, wy: -0.4, rgrip: 1, lhx: 0.1, lhy: -0.1, lhz: 0.6, crouch: 8, chestYaw: -0.3, fx1: 0.8 }, 'snap'),
    K(1.15, { rhx: 0.1, rhy: 0.05, rhz: 0.95, wp: 0.05, wy: 0.1, rgrip: 1, lhx: 0.9, lhy: 0.2, lhz: -0.3, crouch: 10, lean: 0.1, chestYaw: -0.1, fx1: 0.6 }, 'out'),
  ], { equipAt: (t) => (t < 0.74 ? 'primary' : 'secondary'), expr: 'confident', contacts: [{ t: 0.74, kind: 'draw', label: 'weapon swap' }], tags: ['switch'] }));

  // ---- ability clips
  list.push(clip('bat-swarm', 'Bat Swarm Transformation', 3.2, [
    K(0.3, { crouch: 8, lean: -0.06, chestLean: -0.12, headPitch: -0.2, rhx: 0.45, rhy: -0.5, lhx: 0.45, lhy: -0.5, fx1: 0.4 }, 'out'),
    K(0.7, { crouch: 4, chestLean: -0.2, headPitch: -0.3, rhx: 1, rhy: 0.35, rhz: 0, lhx: 1, lhy: 0.35, lhz: 0, rgrip: 0, lgrip: 0, fx1: 1.1, fx2: 0.7, fx3: 0.7, air: 3 }, 'back'),
    K(1.3, { crouch: 2, chestLean: -0.2, headPitch: -0.3, rhx: 1, rhy: 0.4, lhx: 1, lhy: 0.4, fx1: 1.3, fx2: 1, fx3: 1, air: 5 }, 'io'),
    K(2.3, { crouch: 2, chestLean: -0.2, headPitch: -0.3, rhx: 1, rhy: 0.4, lhx: 1, lhy: 0.4, fx1: 1.2, fx2: 1, fx3: 1, air: 4 }, 'io'),
    K(2.75, { crouch: 10, lean: 0.06, chestLean: 0.1, headPitch: 0.1, rhx: 0.5, rhy: -0.55, lhx: 0.5, lhy: -0.55, fx1: 0.6 }, 'out'),
  ], { equip: 'none', expr: 'signature', contacts: [{ t: 0.7, kind: 'cast', label: 'dissolve begins' }, { t: 2.35, kind: 'cast', label: 'reform begins' }], tags: ['ability', 'signature'] }));

  list.push(clip('blood-magic', 'Blood Magic', 2.8, [
    K(0.45, { crouch: 7, lean: -0.05, chestLean: -0.1, headPitch: -0.1, rhx: 0.5, rhy: 0.1, rhz: 0.35, lhx: 0.4, lhy: -0.3, lhz: 0.3, rgrip: 0.2, lgrip: 0.4, chestYaw: 0.15 }, 'out'),
    K(1.0, { crouch: 9, lean: 0.02, chestLean: 0.0, headPitch: -0.05, rhx: 0.2, rhy: 0.35, rhz: 0.7, lhx: 0.7, lhy: 0.2, lhz: 0.2, rgrip: 0, lgrip: 0, rwr: 0.5, fx1: 0.6, chestYaw: -0.1 }, 'out'),
    K(1.35, { crouch: 13, lean: 0.18, chestLean: 0.1, headPitch: 0.0, rhx: 0.1, rhy: 0.15, rhz: 0.98, lhx: 0.9, lhy: 0.3, lhz: -0.2, rgrip: 0, lgrip: 0, fx1: 1, rfz: 14, lfz: -12, rz: 7 }, 'snap'),
    K(2.0, { crouch: 12, lean: 0.14, chestLean: 0.08, rhx: 0.1, rhy: 0.2, rhz: 0.98, lhx: 0.9, lhy: 0.3, lhz: -0.2, rgrip: 0, lgrip: 0, fx1: 0.8, rfz: 14, lfz: -12, rz: 6 }, 'io'),
  ], { equip: 'none', expr: 'signature', contacts: [{ t: 1.35, kind: 'cast', label: 'blood tendrils release' }], tags: ['ability'] }));

  list.push(clip('mist-step', 'Mist Movement', 2.6, [
    K(0.4, { crouch: 6, lean: 0.05, fx4: 1, fx2: 1, fx3: 1, fx1: 0.5, rhx: -0.1, rhy: 0.35, rhz: 0.5, lhx: -0.1, lhy: 0.35, lhz: 0.5, rgrip: 0.2, lgrip: 0.2, headPitch: 0.15 }, 'out'),
    K(0.85, { crouch: 12, lean: 0.25, fx4: 1, fx2: 1, fx3: 1, fx1: 0.8, headPitch: 0.15, rhx: -0.1, rhy: 0.3, rhz: 0.5, lhx: -0.1, lhy: 0.3, lhz: 0.5 }, 'io'),
    K(1.15, { tx: 6, crouch: 14, lean: 0.35, fx1: 1, fx4: 0, fx2: 0.5, fx3: 0.5 }, 'io'),
    K(1.7, { tx: 84, crouch: 14, lean: 0.35, fx1: 1, fx4: 0, fx2: 0.5, fx3: 0.5 }, 'io'),
    K(2.2, { tx: 84, crouch: 3, lean: -0.02, rhx: 1, rhy: 0.3, lhx: 1, lhy: 0.3, rgrip: 0, lgrip: 0, fx1: 1.1, fx2: 0.8, fx3: 0.8, fx4: 0, chestLean: -0.15, headPitch: -0.2 }, 'back'),
    K(2.6, { tx: 84, crouch: 4, rhx: 0.3, rhy: -0.8, rhz: 0.1, lhx: 0.3, lhy: -0.8, lhz: 0.1, fx1: 0.3, fx2: 0, fx3: 0, fx4: 0, rgrip: 0.55, lgrip: 0.3 }, 'io'),
  ], { equip: 'none', expr: 'confident', tags: ['ability', 'hold'], contacts: [{ t: 1.15, kind: 'cast', label: 'mist dash' }, { t: 1.7, kind: 'land', label: 'reform' }] }));

  const out: Record<string, Clip> = {};
  for (const c of list) out[c.id] = c;
  return out;
}

export const DRACULA_CLIP_ORDER = ['idle', 'breathe', 'walk', 'run', 'turn', 'alert', 'ready', 'attack', 'attack2', 'heavy', 'dodge', 'defend', 'hit', 'injured', 'switch-weapon', 'cape-flourish', 'bat-swarm', 'blood-magic', 'mist-step', 'victory', 'defeat'];
