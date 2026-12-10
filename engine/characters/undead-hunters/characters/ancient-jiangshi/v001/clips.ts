import { frac, sstep } from '../../../core/math';
import { K, clip, standardClips, type Style } from '../../../motion/clips';
import type { Clip, ProcFn } from '../../../core/types';

// rigid forward arms, feet together, stiff spine
export const REST = { rhx: 0.1, rhy: -0.08, rhz: 0.96, lhx: 0.1, lhy: -0.08, lhz: 0.96, rgrip: 0.05, lgrip: 0.05, rfx: -6, lfx: -6, rfy: 0.04, lfy: 0.04, headPitch: 0.1, chestLean: 0.05, wp: 1.0, wy: 0.0 };
const ARMS = { rhx: 0.1, rhy: -0.08, rhz: 0.96, lhx: 0.1, lhy: -0.08, lhz: 0.96 };

const hop = (period: number, stride: number, h: number, pre: number): ProcFn => (t, dur, p, b) => {
  const ph = t / dur;
  const u = frac(ph - 0.75);
  let fz: number, air = 0, crouch = 0;
  if (u < 0.5) { fz = stride / 2 - stride * (u / 0.5); crouch = pre * (1 - sstep(u / 0.16)) + pre * 0.9 * sstep((u - 0.34) / 0.16); }
  else { const s = (u - 0.5) / 0.5; fz = -stride / 2 + stride * sstep(s); air = h * Math.sin(Math.PI * s); }
  p.rfz = fz; p.lfz = fz; p.rfl = 0; p.lfl = 0; p.rfp = air > 1 ? -0.5 : 0; p.lfp = p.rfp;
  p.air = air; p.crouch = b.crouch + crouch; p.lean = b.lean + 0.06; p.chestLean = b.chestLean + 0.02 * Math.sin(ph * Math.PI * 2);
  p.rhy = b.rhy + air * 0.0015; p.lhy = b.lhy + air * 0.0015;
  p.headPitch = b.headPitch + air * 0.002; p.rx = 0;
  void period;
};

const style: Style = {
  breath: 0.35, shift: 0.3, look: 0.5,
  walk: { period: 1, stride: 40, lift: 0, sf: 0.5, crouch: 0, sway: 0, arm: 0, armUp: 0, lean: 0, twist: 0, roll: 0 },
  run: { period: 1, stride: 40, lift: 0, sf: 0.5, crouch: 0, sway: 0, arm: 0, armUp: 0, lean: 0, twist: 0, roll: 0 },
  ready: { ...ARMS, crouch: 3, headPitch: 0.16, lean: 0.06, rhx: 0.35, lhx: 0.35, rgrip: 0.2, lgrip: 0.2 },
  alert: { ...ARMS, crouch: 2, rhy: -0.2, lhy: -0.2 },
  injured: { crouch: 6, lean: 0.14, chestLean: 0.18, headPitch: 0.3, rhy: -0.5, lhy: -0.5, rhz: 0.6, lhz: 0.6, headRoll: 0.2 },
  victory: { rhx: 0.9, rhy: 0.5, rhz: 0.3, lhx: 0.9, lhy: 0.5, lhz: 0.3, headPitch: -0.35, chestLean: -0.15, rgrip: 0, lgrip: 0 },
  turn: { spin: Math.PI * 2 },
};

export function jiangshiClips(): Record<string, Clip> {
  const list = standardClips(style).filter((c) => !['walk', 'run', 'idle', 'alert'].includes(c.id));
  list.push(clip('idle', 'Idle (rigid, twitching)', 4.2, [], {
    loop: true, tags: ['idle'],
    proc: (t, d, p, b) => {
      const w = Math.sin((t / d) * Math.PI * 2);
      const tw = Math.pow(Math.max(0, Math.sin((t / d) * Math.PI * 6 + 1)), 18);
      p.chestLean = b.chestLean + w * 0.01; p.headRoll = 0.1 + w * 0.04 + tw * 0.22; p.headYaw = tw * 0.25 - 0.03;
      p.rhy = b.rhy + Math.sin(t * 22) * 0.012 * tw; p.lhy = b.lhy + Math.sin(t * 19) * 0.012 * tw; p.rhz = b.rhz - tw * 0.04;
      p.rgrip = 0.05 + tw * 0.6; p.lgrip = 0.05 + tw * 0.6; p.crouch = b.crouch + tw * 1.2;
    },
  }));
  list.push(clip('walk', 'Hop (stiff advance)', 0.9, [], { loop: true, proc: hop(0.9, 40, 9, 5), rootSpeed: 40 / (0.5 * 0.9), tags: ['locomotion'], contacts: [{ t: 0.2, kind: 'foot', label: 'both feet land' }] }));
  list.push(clip('run', 'Pursuit Hop', 0.62, [], { loop: true, proc: hop(0.62, 84, 24, 9), rootSpeed: 84 / (0.5 * 0.62), tags: ['locomotion'], contacts: [{ t: 0.15, kind: 'foot', label: 'both feet land' }] }));
  list.push(clip('alert', 'Alert (snapping head)', 3, [
    K(0.2, { headYaw: -0.85, headRoll: 0.2 }, 'snap'), K(0.9, { headYaw: -0.85, headRoll: 0.2 }),
    K(1.0, { headYaw: 0.9, headRoll: -0.25, headPitch: 0.2 }, 'snap'), K(1.9, { headYaw: 0.9, headRoll: -0.25, headPitch: 0.2 }),
    K(2.0, { headYaw: 0, headPitch: -0.12, headRoll: 0 }, 'snap'), K(2.6, { headYaw: 0, headPitch: -0.12 }),
  ], { loop: true, base: style.alert, expr: 'angry', tags: ['alert'] }));

  list.push(clip('attack', 'Claw Rake', 1.0, [
    K(0.3, { rhx: 0.95, rhy: 0.35, rhz: 0.35, rgrip: 0, lean: -0.08, rz: -4, chestYaw: -0.5, crouch: 6, headPitch: -0.1 }, 'out'),
    K(0.45, { rhx: -0.3, rhy: -0.35, rhz: 0.9, rgrip: 0.1, lean: 0.2, rz: 12, chestYaw: 0.7, crouch: 11, headPitch: 0.25, lhx: 0.2, lhy: -0.15, lhz: 0.9 }, 'snap'),
    K(0.7, { rhx: -0.5, rhy: -0.55, rhz: 0.7, lean: 0.22, rz: 13, chestYaw: 0.85, crouch: 11 }, 'out'),
  ], { equip: 'none', expr: 'angry', contacts: [{ t: 0.45, kind: 'hit', label: 'claw rake' }], tags: ['attack'] }));
  list.push(clip('attack2', 'Lunge Bite', 1.1, [
    K(0.3, { crouch: 12, lean: -0.1, chestLean: -0.12, headPitch: -0.4, rhx: 0.6, lhx: 0.6, rhy: 0.25, lhy: 0.25, rz: -4 }, 'out'),
    K(0.5, { crouch: 14, lean: 0.35, chestLean: 0.3, headPitch: 0.5, rz: 16, rhx: 0.05, lhx: 0.05, rhy: -0.1, lhy: -0.1, rhz: 1, lhz: 1, rgrip: 0.9, lgrip: 0.9, air: 4 }, 'snap'),
    K(0.8, { crouch: 14, lean: 0.38, chestLean: 0.32, headPitch: 0.55, rz: 17, rgrip: 0.9, lgrip: 0.9 }, 'out'),
  ], { equip: 'none', expr: 'signature', contacts: [{ t: 0.5, kind: 'hit', label: 'bite' }], tags: ['attack'] }));
  list.push(clip('heavy', 'Ge Sweep (heavy)', 1.7, [
    K(0.55, { chestYaw: -1.1, pelvisYaw: -0.5, lean: -0.05, rz: -6, crouch: 9, rhx: 0.5, rhy: 0.25, rhz: 0.3, wp: 0.0, wy: -1.5, ltw: 1, rgrip: 1, lgrip: 1, headYaw: 0.8 }, 'out'),
    K(0.8, { chestYaw: 1.2, pelvisYaw: 0.6, lean: 0.12, rz: 12, crouch: 14, rhx: 0.1, rhy: -0.15, rhz: 0.85, wp: 0.0, wy: 1.4, ltw: 1, rgrip: 1, lgrip: 1, headYaw: -0.6, air: 3 }, 'snap'),
    K(1.05, { chestYaw: 1.4, pelvisYaw: 0.7, lean: 0.14, rz: 13, crouch: 14, wy: 1.75, ltw: 1, rgrip: 1, lgrip: 1, rhz: 0.7, headYaw: -0.7 }, 'out'),
    K(1.5, { chestYaw: 0.3, lean: 0.05, crouch: 5, wy: 0.3, ltw: 1 }, 'io'),
  ], { equip: 'primary', expr: 'angry', contacts: [{ t: 0.8, kind: 'hit', label: 'ge blade contact' }], tags: ['attack', 'heavy'] }));
  list.push(clip('dodge', 'Back-hop (dodge)', 0.85, [
    K(0.12, { crouch: 9, lean: -0.05 }, 'out'),
    K(0.4, { tx: -50, air: 26, lean: -0.15, chestLean: -0.1, rfz: -6, lfz: -6, rfp: -0.5, lfp: -0.5 }, 'out'),
    K(0.62, { tx: -62, air: 0, crouch: 14, lean: 0.05 }, 'in'),
    K(0.85, { tx: -62, crouch: 2 }, 'io'),
  ], { expr: 'angry', tags: ['evade', 'hold'] }));
  list.push(clip('defend', 'Cross-arm Ward', 1.4, [
    K(0.15, { rhx: -0.35, rhy: 0.3, rhz: 0.62, lhx: -0.35, lhy: 0.3, lhz: 0.62, rgrip: 0.8, lgrip: 0.8, crouch: 8, lean: 0.08, headPitch: 0.25, fx1: 0.6, rz: -2 }, 'snap'),
    K(0.8, { rhx: -0.4, rhy: 0.34, rhz: 0.6, lhx: -0.4, lhy: 0.34, lhz: 0.6, rgrip: 0.8, lgrip: 0.8, crouch: 9, lean: 0.1, headPitch: 0.28, fx1: 1, rz: -2 }, 'io'),
    K(1.0, { rhx: -0.4, rhy: 0.34, rhz: 0.6, lhx: -0.4, lhy: 0.34, lhz: 0.6, rgrip: 0.8, lgrip: 0.8, crouch: 9, lean: 0.1, headPitch: 0.28, fx1: 0.8, rz: -2 }, 'io'),
  ], { equip: 'none', expr: 'angry', tags: ['defense'] }));
  list.push(clip('switch-weapon', 'Weapon Switch (ge → bell)', 1.6, [
    K(0.3, { rhx: 0.3, rhy: 0.1, rhz: 0.8, wp: 1.2, wy: 0.2, rgrip: 1, crouch: 5, ltw: 0 }, 'out'),
    K(0.7, { rhx: 0.5, rhy: 0.5, rhz: -0.5, wp: 1.0, wy: 0.0, rgrip: 0.5, crouch: 7, headPitch: 0.0 }, 'io'),
    K(1.0, { rhx: 0.3, rhy: 0.55, rhz: 0.45, wp: 0.9, wy: 0.0, rgrip: 1, crouch: 4, lean: -0.05, headPitch: -0.2 }, 'snap'),
  ], { equipAt: (t) => (t < 0.72 ? 'primary' : 'secondary'), expr: 'neutral', contacts: [{ t: 0.72, kind: 'draw', label: 'weapon swap' }], tags: ['switch'] }));

  list.push(clip('supernatural-leap', 'Supernatural Leap', 2.4, [
    K(0.2, { crouch: 12, lean: 0.05, rhy: 0.1, lhy: 0.1 }, 'out'),
    K(0.55, { crouch: 42, lean: 0.12, chestLean: 0.1, rhy: -0.2, lhy: -0.2, rz: -3, headPitch: 0.15, rfz: 4, lfz: 4 }, 'io'),
    K(0.75, { crouch: 0, air: 22, tx: 18, lean: 0.12, rfp: -0.8, lfp: -0.8, rhz: 1, lhz: 1, rhy: 0.05, lhy: 0.05, fx1: 1 }, 'snap'),
    K(1.15, { crouch: 0, air: 128, tx: 84, lean: 0.2, rfp: -0.8, lfp: -0.8, rhz: 1, lhz: 1, rhy: 0.1, lhy: 0.1, fx1: 1, headPitch: 0.02 }, 'out'),
    K(1.55, { crouch: 0, air: 6, tx: 154, lean: 0.25, rfp: -0.4, lfp: -0.4, rhy: -0.1, lhy: -0.1, fx1: 1 }, 'in'),
    K(1.75, { crouch: 36, air: 0, tx: 156, lean: 0.12, chestLean: 0.1, rfz: 4, lfz: 4, fx1: 0.4 }, 'out'),
    K(2.2, { crouch: 4, air: 0, tx: 156, lean: 0.04, fx1: 0 }, 'io'),
  ], { equip: 'none', expr: 'signature', tags: ['ability', 'hold'], contacts: [{ t: 0.75, kind: 'cast', label: 'launch' }, { t: 1.55, kind: 'land', label: 'impact' }] }));
  list.push(clip('life-absorb', 'Life-energy Absorption', 3.0, [
    K(0.5, { rhx: 0.8, rhy: 0.3, rhz: 0.7, lhx: 0.8, lhy: 0.3, lhz: 0.7, rgrip: 0, lgrip: 0, headPitch: -0.1, crouch: 4, fx1: 0.4 }, 'out'),
    K(1.0, { rhx: 1.0, rhy: 0.42, rhz: 0.35, lhx: 1.0, lhy: 0.42, lhz: 0.35, rgrip: 0, lgrip: 0, headPitch: -0.45, chestLean: -0.22, crouch: 2, fx1: 1, fx2: 1 }, 'back'),
    K(2.2, { rhx: 1.0, rhy: 0.38, rhz: 0.35, lhx: 1.0, lhy: 0.38, lhz: 0.35, headPitch: -0.45, chestLean: -0.22, crouch: 2, fx1: 1, fx2: 1 }, 'io'),
    K(2.7, { rhx: 0.4, rhy: -0.1, rhz: 0.9, lhx: 0.4, lhy: -0.1, lhz: 0.9, headPitch: 0.15, chestLean: 0.1, crouch: 5, fx1: 0.3, fx2: 0.2 }, 'out'),
  ], { equip: 'none', expr: 'signature', tags: ['ability'], contacts: [{ t: 1.0, kind: 'cast', label: 'draw begins' }] }));
  list.push(clip('summon', 'Cursed Summoning', 3.0, [
    K(0.4, { rhx: 0.4, rhy: 0.55, rhz: 0.45, wp: 0.9, rgrip: 1, crouch: 6, headPitch: -0.2, lhx: 0.4, lhy: -0.5, lhz: 0.5 }, 'out'),
    K(0.8, { rhx: 0.5, rhy: 0.7, rhz: 0.3, wp: 0.9, rgrip: 1, crouch: 4, headPitch: -0.3, chestLean: -0.12, fx2: 1 }, 'io'),
    K(1.05, { rhx: 0.4, rhy: 0.0, rhz: 0.65, wp: 0.2, rgrip: 1, crouch: 14, lean: 0.1, chestLean: 0.15, fx2: 1, lhx: 0.7, lhy: -0.8, lhz: 0.2, headPitch: 0.1 }, 'snap'),
    K(1.4, { rhx: 0.6, rhy: 0.6, rhz: 0.3, wp: 0.9, rgrip: 1, crouch: 4, headPitch: -0.3, fx2: 1 }, 'io'),
    K(1.7, { rhx: 0.4, rhy: 0.0, rhz: 0.65, wp: 0.2, rgrip: 1, crouch: 14, lean: 0.1, chestLean: 0.15, fx2: 1, lhx: 0.7, lhy: -0.8 }, 'snap'),
    K(2.4, { rhx: 0.6, rhy: 0.5, rhz: 0.4, wp: 0.9, rgrip: 1, crouch: 5, headPitch: -0.25, fx2: 0.6 }, 'io'),
  ], { equip: 'secondary', expr: 'signature', tags: ['ability'], contacts: [{ t: 1.05, kind: 'cast', label: 'bell toll 1' }, { t: 1.7, kind: 'cast', label: 'bell toll 2' }] }));

  const out: Record<string, Clip> = {};
  for (const c of list) out[c.id] = c;
  return out;
}
export const JS_CLIP_ORDER = ['idle', 'breathe', 'walk', 'run', 'turn', 'alert', 'ready', 'attack', 'attack2', 'heavy', 'dodge', 'defend', 'hit', 'injured', 'switch-weapon', 'supernatural-leap', 'life-absorb', 'summon', 'victory', 'defeat'];
