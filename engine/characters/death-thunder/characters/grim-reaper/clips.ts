// Grim Reaper animation library: 21 deterministic keyframed clips (hover-locomotion, scythe combat, signature abilities).
import { Key, Pose, TAU, addPose, keyed } from '../../runtime/core';
import { HP0 } from '../../runtime/humanoid';
import type { ClipDef, ContactFrame } from '../../runtime/types';

export const R0: Pose = {
  ...HP0, lean: 4, chest: 2, hp: 14, hover: 6, ry: -2, ghost: 1, jaw: 0,
  lfx: -10, rfx: -10, lfy: 6, rfy: 6, lfp: 55, rfp: 55, lfz: 12, rfz: -12,
  rhx: 16, rhy: -50, rhz: -40, lhx: 2, lhy: -62, lhz: 32, lel: 0.8, rel: 0.8, wa: 3, wtw: 42, cape: 0.2,
};
const RDY: Pose = { wtw: 0, twoH: 1, wa: 28, lean: 14, chest: 6, hp: 20, hover: 9, rhx: 22, rhy: -42, rhz: -36, ry: -4 };
const K = (t: number, p: Pose, e?: Key[2]): Key => [t, p, e];

function clip(id: string, label: string, category: ClipDef['category'], duration: number, loop: boolean, keys: Key[], opt: { contacts?: ContactFrame[]; amb?: number; cycles?: number } = {}): ClipDef {
  const amb = opt.amb ?? 1;
  const cyc = opt.cycles ?? 1;
  return {
    id, label, category, duration, loop, contacts: opt.contacts,
    pose: (t) => {
      const p = keyed(t, keys, R0);
      const ph = (t / duration) * TAU * cyc;
      return addPose(p, { hover: Math.sin(ph) * 1.6 * amb, chest: Math.sin(ph) * 0.9 * amb, hp: Math.sin(ph + 0.8) * 1.2 * amb, cape: Math.sin(ph) * 0.2 * amb });
    },
  };
}
const ready = { ...RDY };

export const REAPER_CLIPS: Record<string, ClipDef> = Object.fromEntries([
  clip('idle', 'Idle — brooding hover', 'idle', 120, true, [K(0, {}), K(60, { hp: 18, hy: 12, wa: 4, lean: 5, hover: 9 }), K(120, {})]),
  clip('breathe', 'Ambient — grave breath', 'idle', 150, true, [K(0, {}), K(75, { hover: 12, chest: -3, lean: 1, hp: 8, cape: 0.6, lhy: -56, rhy: -46, hy: -8 }), K(150, {})]),
  clip('glide', 'Walk — gliding drift', 'locomotion', 60, true, [
    K(0, { hover: 10, lean: 11, hp: 10, rhx: 30, wa: 10, twist: -4, gv: 3.4, cape: 0.8, lfx: -14, rfx: -20, lfy: 4, rfy: 9 }),
    K(30, { hover: 13, lean: 12, wa: 14, twist: 4, lfx: -22, rfx: -12, lfy: 9, rfy: 4, ry: -3 }),
    K(60, { hover: 10, lean: 11, wa: 10, twist: -4, lfx: -14, rfx: -20, lfy: 4, rfy: 9, ry: -2 }),
  ], { contacts: [{ frame: 0, kind: 'effect', socket: 'hem', note: 'mist puff' }, { frame: 30, kind: 'effect', socket: 'hem', note: 'mist puff' }] }),
  clip('pursue', 'Run — relentless pursuit', 'locomotion', 34, true, [
    K(0, { ...ready, lean: 30, chest: 8, hp: -2, hover: 18, gv: 8, cape: 1.4, wa: 74, twoH: 1, rhx: 30, rhy: -40, lfx: -26, rfx: -34, lfy: 10, rfy: 2, ry: -6, twist: -6 }),
    K(17, { lean: 33, hover: 22, wa: 70, lfx: -34, rfx: -24, lfy: 2, rfy: 10, ry: -9, twist: 6 }),
    K(34, { lean: 30, hover: 18, wa: 74, lfx: -26, rfx: -34, lfy: 10, rfy: 2, ry: -6, twist: -6 }),
  ], { cycles: 2 }),
  clip('turn', 'Turn — pivot to face away', 'locomotion', 44, false, [
    K(0, {}), K(8, { hy: -26, twist: -8, hp: 10, hover: 8 }), K(28, { yaw: 150, hy: -10, twist: 0, hover: 12, cape: 1.2, lean: 8 }, 'inOutCubic'), K(44, { yaw: 180, hy: 0, hover: 6, cape: 0.2, lean: 4 }, 'outCubic'),
  ]),
  clip('alert', 'Alert — senses the living', 'idle', 64, false, [
    K(0, {}), K(5, { lean: 7, hp: 24, hover: 5 }), K(16, { lean: -7, chest: -7, hp: -12, hover: 14, hy: 20, rhy: -34, wa: -3, twoH: 0.5, lhx: 16, lhy: -34, lhz: 26 }, 'outBack'),
    K(34, { hy: -16, hp: -8, hover: 15 }), K(64, { hy: 0 }),
  ], { amb: 0.4 }),
  clip('ready', 'Ready stance — two-hand guard', 'idle', 80, true, [
    K(0, { ...ready }), K(40, { ...ready, lean: 16, hover: 11, wa: 32, hp: 22, cape: 0.7 }), K(80, { ...ready }),
  ]),
  clip('attack_slash', 'Basic attack — crescent slash', 'attack', 42, false, [
    K(0, { ...ready }),
    K(9, { twist: -50, lean: 6, chest: -2, wa: -34, wyaw: -50, rhx: 8, rhy: -44, rhz: -34, hover: 11, hp: 10, ry: -3 }, 'outCubic'),
    K(15, { twist: 52, lean: 26, chest: 8, wa: 72, wyaw: 34, rhx: 44, rhy: -40, rhz: -10, hover: 13, ry: -8, hp: 18 }, 'snap'),
    K(23, { twist: 62, lean: 30, wa: 90, wyaw: 56, rhx: 52, hover: 11 }, 'outCubic'),
    K(42, { ...ready }, 'inOutCubic'),
  ], { contacts: [{ frame: 15, kind: 'weapon-contact', socket: 'bladeMid', note: 'slash contact' }], amb: 0.2 }),
  clip('attack_reverse', 'Secondary attack — rising backhand reap', 'attack', 40, false, [
    K(0, { ...ready }),
    K(9, { twist: 42, lean: 16, wa: 104, wyaw: 60, rhx: 36, rhy: -72, rhz: -36, hover: 5, hp: 16, ry: -10 }, 'outCubic'),
    K(16, { twist: -40, lean: 22, wa: -8, wyaw: -22, rhx: 44, rhy: -22, rhz: -26, hover: 17, ry: -4 }, 'snap'),
    K(26, { twist: -50, lean: 14, wa: -42, wyaw: -30, rhy: 0, hover: 19 }, 'outCubic'),
    K(40, { ...ready }, 'inOutCubic'),
  ], { contacts: [{ frame: 16, kind: 'weapon-contact', socket: 'bladeTip', note: 'upward reap' }], amb: 0.2 }),
  clip('attack_heavy', 'Heavy attack — executioner’s reap', 'attack', 74, false, [
    K(0, { ...ready }),
    K(20, { twoH: 1, lean: -14, chest: -8, hp: -8, wa: -78, rhx: 4, rhy: 14, rhz: -22, hover: 28, ry: 0, cape: 1.1 }, 'outBack'),
    K(30, { lean: -17, wa: -84, hover: 31 }, 'linear'),
    K(37, { lean: 40, chest: 12, hp: 28, wa: 142, rhx: 48, rhy: -44, rhz: -18, hover: 8, ry: -16, cape: 1.6 }, 'snap'),
    K(46, { lean: 38, wa: 152, hover: 5 }, 'outQuad'),
    K(74, { ...ready }, 'inOutCubic'),
  ], { contacts: [{ frame: 37, kind: 'impact', socket: 'bladeTip', note: 'ground-splitting reap' }], amb: 0.1 }),
  clip('dodge', 'Dodge — phase sidestep', 'defense', 32, false, [
    K(0, { ...ready }), K(5, { bend: 6, lean: 8, hover: 7 }),
    K(13, { bend: -20, lean: 16, hover: 13, rz: -46, rx: -34, ghost: 0.3, wa: 20 }, 'snap'), K(22, { rz: -48, rx: -36, ghost: 0.5, bend: -14 }, 'linear'), K(32, { ...ready, rz: 0, rx: 0, ghost: 1 }, 'inOutCubic'),
  ], { amb: 0.2 }),
  clip('defend', 'Defense — scythe bar guard', 'defense', 64, true, [
    K(0, { twoH: 1, wa: 90, wyaw: 90, rhx: 22, rhy: -30, rhz: -30, lean: 10, chest: 4, hp: 18, hover: 8 }),
    K(32, { wa: 92, rhy: -26, hover: 10, lean: 12 }), K(64, { wa: 90, rhy: -30, hover: 8, lean: 10 }),
  ]),
  clip('hit', 'Hit reaction — spectral recoil', 'reaction', 30, false, [
    K(0, { ...ready }), K(3, { lean: -22, chest: -14, hp: -24, hover: 13, rx: -14, hy: -8, twoH: 0.6, wa: -6, ghost: 0.7 }, 'outQuart'), K(11, { lean: -10, rx: -18, hp: -4, ghost: 0.9 }, 'outQuad'), K(30, { ...ready, rx: 0 }, 'inOutCubic'),
  ], { amb: 0.2 }),
  clip('injured', 'Injured — cracked and listing', 'reaction', 100, true, [
    K(0, { lean: 18, chest: 10, hp: 30, hover: 3, ry: -6, lhx: 18, lhy: -34, lhz: 12, lel: 0.5, wa: 14, bend: 3, cape: 0.1 }), K(50, { lean: 21, hp: 34, hy: 10, hover: 1, bend: -3, ry: -8 }), K(100, { lean: 18, chest: 10, hp: 30, hover: 3, ry: -6, bend: 3, hy: 0 }),
  ]),
  clip('soul_extract', 'Signature — soul extraction', 'signature', 96, false, [
    K(0, { ...ready }),
    K(14, { twist: -42, wa: -20, wyaw: -30, lean: 6, hover: 12, rhx: 14, rhy: -44, rhz: -32, hp: 10 }, 'outCubic'),
    K(26, { twist: 46, wa: 82, wyaw: 36, lean: 28, rhx: 50, rhy: -42, rhz: -10, hover: 12, hp: 18, ry: -8 }, 'snap'),
    K(38, { twist: 24, wa: 70, wyaw: 14, lean: 16, twoH: 0, lhx: 6, lhy: -50, lhz: 26 }, 'outCubic'),
    K(56, { twist: 26, lean: 8, hp: -8, hover: 18, lhx: 56, lhy: -14, lhz: 16, lel: 0.3, rhx: 36, rhy: -52, wa: 60, wyaw: 10 }, 'inOutCubic'),
    K(76, { lhx: 40, lhy: -30, lhz: 22, hover: 20, hp: -4 }, 'inOutCubic'),
    K(96, { ...ready, twoH: 1 }, 'inOutCubic'),
  ], { contacts: [{ frame: 26, kind: 'weapon-contact', socket: 'bladeMid', note: 'blade passes through target' }, { frame: 44, kind: 'effect', socket: 'handL', note: 'soul pulled' }], amb: 0.3 }),
  clip('spectral_move', 'Signature — spectral movement', 'signature', 76, false, [
    K(0, { ...ready, twoH: 0.6 }), K(6, { lean: 26, hover: 14, ghost: 0.75, wa: 60, rx: 4 }, 'outCubic'),
    K(16, { lean: 34, hover: 18, ghost: 0.2, rx: 130, wa: 70, cape: 2, gv: 18 }, 'snap'), K(44, { lean: 18, hover: 14, ghost: 0.35, rx: 140, cape: 1.2, gv: 0 }, 'linear'),
    K(62, { lean: 12, hover: 11, ghost: 0.8, rx: 12, cape: 0.8 }, 'inOutCubic'), K(76, { ...ready, rx: 0, ghost: 1 }, 'outCubic'),
  ], { contacts: [{ frame: 16, kind: 'effect', socket: 'chestCore', note: 'phase out' }] }),
  clip('death_mark', 'Signature — death mark', 'signature', 92, false, [
    K(0, { ...R0 }),
    K(14, { lean: 6, hp: -8, hover: 14, twist: 16, lhx: 54, lhy: -8, lhz: 12, lel: 0.3, hy: -6, rhx: 22, rhy: -48, wa: 2, cape: 0.8 }, 'outCubic'),
    K(34, { lhx: 66, lhy: -12, lhz: 10, hp: -4, hover: 16 }, 'outBack'),
    K(70, { lhx: 62, lhy: -10, lhz: 10, hover: 15 }, 'linear'),
    K(92, { ...R0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 34, kind: 'effect', socket: 'handL', note: 'sigil brand' }] }),
  clip('victory', 'Victory — scythe raised, hollow laugh', 'emote', 100, true, [
    K(0, { rhx: 8, rhy: 24, rhz: -22, wa: 0, hover: 16, lean: -8, chest: -8, hp: -14, lhx: 12, lhy: -26, lhz: 40, jaw: 0.6 }),
    K(25, { hover: 20, jaw: 0.1, chest: -6, hp: -10 }), K(50, { hover: 16, jaw: 0.7, chest: -9 }), K(75, { hover: 21, jaw: 0.15 }), K(100, { hover: 16, jaw: 0.6 }),
  ], { cycles: 4 }),
  clip('retreat', 'Retreat — fade into mist', 'emote', 64, false, [
    K(0, {}), K(10, { lean: -8, hp: -6, hover: 12, rx: -6 }), K(40, { rx: -90, ghost: 0.25, lean: -12, hover: 14, cape: 1.4, gv: -4 }, 'inOutCubic'), K(64, { rx: -130, ghost: 0, gv: -4 }, 'linear'),
  ]),
  clip('defeat', 'Defeat — crumbling to the ground', 'emote', 80, false, [
    K(0, {}), K(14, { lean: 14, hp: 24, hover: 3, ry: -10, wa: 20 }), K(40, { lean: 40, chest: 22, hp: 38, hover: 0, ry: -42, lhx: 30, lhy: -50, lhz: 30, rhx: 20, rhy: -34, wa: 24, jaw: 0.4, cape: 0 }, 'inCubic'), K(80, { lean: 46, chest: 24, hp: 40, hover: 0, ry: -46, jaw: 0.1, wa: 28 }, 'outCubic'),
  ], { amb: 0 }),
  clip('hover_pose', 'Presentation — hooded stillness', 'idle', 90, true, [
    K(0, { lean: -2, chest: -2, hp: 4, hover: 14, rhx: 24, rhy: -52, lhx: 10, lhy: -50, lhz: 20, twoH: 0.8, wa: 0 }), K(45, { hover: 17, hp: 6 }), K(90, { hover: 14 }),
  ]),
].map((c) => [c.id, c]));

export const REAPER_CLIP_IDS = Object.keys(REAPER_CLIPS);
