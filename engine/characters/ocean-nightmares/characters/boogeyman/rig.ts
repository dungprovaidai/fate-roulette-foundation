// THE BOOGEYMAN (Ông Ba Bị-inspired original) — long-limbed stooping rig, clip library, expressions, abilities.
// Channels: c1 = sack carried in hand (0 slung on back .. 1 gripped & swung), c2 = nightmare bulge/handprints, c3 = shadow dissolve.
// The sack follows weapon-pitch wp/wa while carried (mouth at the far end).
import { TAU } from '../../../../core/math';
import { ClipDef, ClipLib, PoseKey, keyPose, loopPhase } from '../../motion/clips';
import { H_REST, HDims, HPose, gait } from '../../rig/humanoid';
import type { AbilityDef } from '../types';
import type { ExprTable } from '../factory';

export const DIMS: HDims = { hipW: 46, shW: 100, thigh: 150, shin: 146, ankle: 12, foot: 70, torso: 150, neck: 28, headR: 34, upper: 128, fore: 122, hand: 40 };
export const SACK = { len: 250, grip: 0.3 };

export const REST: HPose = { ...H_REST, lean: 17, hp: 14, lp: 4, la: 9, le: 18, rp: 34, ra: 12, re: 118, wp: 0, wa: 0, grip: 0.7, c1: 0, crouch: 8, rfx: 4, lfx: -4 };
const READY: Partial<HPose> = { crouch: 40, lean: 24, hp: 20, lfz: 40, rfz: -30, lfx: -6, rfx: 8, rp: 70, ra: 22, re: 34, wp: 96, wa: 8, c1: 1, lp: 64, la: 44, le: 34, twist: 10, yaw: 10, hy: -6 };

type K = PoseKey<HPose>;
const mk = (id: string, label: string, category: ClipDef<HPose>['category'], frames: number, loop: boolean, contacts: Record<string, number>, pose: (t: number) => HPose): ClipDef<HPose> => ({ id, label, category, frames, loop, contacts, pose });
const keyed = (id: string, label: string, category: ClipDef<HPose>['category'], frames: number, contacts: Record<string, number>, keys: K[], loop = false) =>
  mk(id, label, category, frames, loop, contacts, (t) => keyPose(t, keys, REST));
const sin = Math.sin;

const clips: ClipDef<HPose>[] = [
  mk('idle', 'Idle — stooped, sack creaking', 'idle', 160, true, {}, (t) => {
    const p = loopPhase(t, 160), b = sin(p * TAU);
    return { ...REST, py: b * 2, lean: 17 + b * 1.4, hy: sin(p * TAU * 0.5) * 16, hr: sin(p * TAU * 0.5 + 1) * 5, lp: 4 + b * 2, la: 9 + b * 1.6, le: 18 + b * 3, brow: -0.2, c2: 0.15 + 0.15 * b };
  }),
  mk('breathe', 'Breathing — rasping inhale', 'idle', 120, true, {}, (t) => {
    const p = loopPhase(t, 120), b = Math.max(0, sin(p * TAU));
    return { ...REST, py: -b * 3, lean: 17 - b * 3, hp: 14 - b * 7, la: 9 + b * 8, ra: 12 + b * 6, eyes: 0.9, c2: 0.3 + 0.4 * b, mouth: b * 0.25 };
  }),
  mk('walk', 'Walk — long loping drag', 'locomotion', 60, true, { footL: 0, footR: 30 }, (t) => {
    const p = loopPhase(t, 60);
    return { ...REST, ...gait(p, { stride: 58, lift: 34, bob: 7, arm: 12, elbow: 8, lean: 19, duty: 0.62, sway: 3.5, twist: 8 }), rp: 34 + sin(p * TAU) * 5, re: 118, lp: 4 + sin(p * TAU + 3.1) * 16, hp: 15, hy: sin(p * TAU) * 8, c2: 0.2 } as HPose;
  }),
  mk('run', 'Run — spidering sprint', 'locomotion', 30, true, { footL: 0, footR: 15 }, (t) => {
    const p = loopPhase(t, 30);
    return { ...REST, ...gait(p, { stride: 104, lift: 72, bob: 22, arm: 62, elbow: 30, lean: 36, duty: 0.36, sway: 4, twist: 14 }), rp: 50 + sin(p * TAU) * 20, re: 70, lp: 40, hp: 22, mouth: 0.3, brow: -0.4, c2: 0.5 } as HPose;
  }),
  keyed('turn', 'Turn — neck-first swivel', 'locomotion', 44, { head: 8 }, [
    [0, {}], [8, { hy: 70, hr: 10, twist: 24, crouch: 14 }, 'outCubic'], [28, { yaw: 100, hy: 20, twist: -10, crouch: 16 }, 'inOutCubic'], [44, { yaw: 180, hy: 0, crouch: 8 }, 'outCubic'],
  ]),
  mk('alert', 'Alert — head snaps up, listening', 'idle', 90, true, {}, (t) => {
    const p = loopPhase(t, 90);
    return { ...REST, lean: 8, hp: -6, hr: 14 + sin(p * TAU) * 4, hy: sin(p * TAU * 2) * 12, lp: 10, la: 30, rp: 30, re: 110, crouch: 4, eyes: 1.3, brow: 0.2, smile: 0.3, mouth: 0.1, c2: 0.5, py: sin(p * TAU * 3) * 0.8 } as HPose;
  }),
  mk('ready', 'Ready — sack held open, hungry', 'idle', 100, true, {}, (t) => {
    const p = loopPhase(t, 100), b = sin(p * TAU);
    return { ...REST, ...READY, py: b * 2, wp: 96 + b * 3, c2: 0.5 + 0.3 * b, smile: 0.5, mouth: 0.15, hy: sin(p * TAU * 0.5) * 6 } as HPose;
  }),
  keyed('swipe', 'Attack I — clawing swipe', 'attack', 38, { anticipation: 9, contact: 16, release: 24 }, [
    [0, READY],
    [9, { crouch: 50, lean: 20, pz: -20, twist: 34, lp: 10, la: 120, le: 40, rp: 50, ra: 80, re: 30, c1: 1, wp: 150, hy: -26, mouth: 0.5, brow: -0.6 }, 'inOutQuad'],
    [16, { crouch: 54, lean: 34, pz: 56, twist: -34, lp: 80, la: 10, le: 14, hp: 26, mouth: 0.9, smile: 0.8, lfz: 64, rfz: -40 }, 'outQuint'],
    [24, { pz: 62, lp: 100, la: 8, twist: -42 }, 'outQuad'], [38, READY, 'inOutCubic'],
  ]),
  keyed('sack_swing', 'Attack II — cursed sack swing', 'attack', 46, { anticipation: 12, contact: 20, release: 30 }, [
    [0, READY],
    [12, { crouch: 56, lean: 12, twist: 52, yaw: 24, rp: 110, ra: 80, re: 50, wp: 130, wa: 100, c1: 1, c2: 0.8, lp: 30, la: 50, hy: -30, rfz: -50, lfz: 20, brow: -0.8 }, 'inOutQuad'],
    [20, { crouch: 50, lean: 30, twist: -54, yaw: -6, rp: 80, ra: 20, re: 16, wp: 92, wa: -60, c2: 1, lfz: 60, rfz: -36, mouth: 0.8, smile: 0.8, pz: 34 }, 'outQuint'],
    [32, { twist: -64, wa: -90, wp: 88, pz: 40, c2: 0.6 }, 'outQuad'], [46, READY, 'inOutCubic'],
  ]),
  keyed('pounce', 'Attack III — hunting pounce', 'attack', 66, { anticipation: 22, contact: 34, release: 44 }, [
    [0, READY],
    [14, { crouch: 110, lean: 40, pz: -24, rp: 40, ra: 40, re: 100, lp: 40, la: 50, le: 100, c1: 1, wp: 130, hp: 24, eyes: 1.3, smile: 0.9, mouth: 0.3, lfz: 30, rfz: -30 }, 'inOutQuad'],
    [26, { py: -60, lfy: 60, rfy: 70, lfp: 40, rfp: 40, lean: 20, pz: 90, rp: 150, ra: 24, re: 12, lp: 130, la: 30, le: 14, wp: 170, c2: 1, mouth: 1, hp: 10 }, 'outCubic'],
    [34, { py: 0, crouch: 70, lean: 36, pz: 150, lfy: 0, rfy: 0, lfp: 0, rfp: 0, lfz: 120, rfz: 50, rp: 90, re: 10, wp: 100, lp: 100, le: 10, c2: 1, mouth: 1, smile: 1 }, 'inCubic'],
    [44, { crouch: 76, pz: 154 }, 'outQuad'], [66, READY, 'inOutCubic'],
  ]),
  keyed('dodge', 'Dodge — fold and slither', 'defense', 30, { slip: 10 }, [
    [0, REST], [6, { crouch: 80, lean: 34, hp: 30, rp: 40, c1: 0 }, 'inOutQuad'],
    [14, { crouch: 120, lean: 46, px: -90, lfx: -90, rfx: -90, roll: -14, twist: 20, hr: -10, la: 50, ra: 60, c3: 0.5 }, 'outQuart'],
    [22, { crouch: 80, px: -96, lfx: -96, rfx: -96, c3: 0.2 }, 'inOutQuad'], [30, REST, 'inOutCubic'],
  ]),
  keyed('defend', 'Defense — coat-and-sack guard', 'defense', 40, { brace: 10, impact: 18 }, [
    [0, READY],
    [10, { crouch: 50, lean: 30, rp: 100, ra: 46, re: 100, lp: 110, la: 40, le: 90, wp: 150, wa: 30, c1: 1, hp: 30, hy: 0, eyes: 0.7, brow: -0.6, c2: 0.9 }, 'outBack'],
    [18, { pz: -14, lean: 36, c2: 1 }, 'outQuad'], [40, READY, 'inOutCubic'],
  ]),
  keyed('hit', 'Hit reaction — folding recoil', 'reaction', 28, { impact: 4 }, [
    [0, REST], [4, { pz: -34, lean: -6, hp: -16, hy: 20, hr: 12, eyes: 0.25, mouth: 0.6, lp: 70, la: 60, rp: 60, roll: 8, crouch: 24, c3: 0.4 }, 'outQuart'],
    [11, { pz: -40, lean: 4, crouch: 36, c3: 0.2 }, 'outQuad'], [28, REST, 'inOutCubic'],
  ]),
  mk('injured', 'Injured — flickering, hunched', 'reaction', 90, true, {}, (t) => {
    const p = loopPhase(t, 90), b = sin(p * TAU * 2);
    return { ...REST, crouch: 50, lean: 34, hp: 28, roll: 7, hy: -10 + b * 3, py: b * 2.6, lp: 70, la: 20, le: 70, rp: 40, re: 120, eyes: 0.6 + 0.3 * Math.max(0, sin(p * TAU * 7)), brow: 0.4, smile: -0.2, mouth: 0.2, c2: 0.8, c3: 0.15 + 0.1 * Math.max(0, sin(p * TAU * 5)) } as HPose;
  }),
  keyed('shadow_step', 'Ability — Shadow Step', 'ability', 70, { vanish: 18, emerge: 40 }, [
    [0, REST],
    [12, { crouch: 70, lean: 34, hp: 20, eyes: 1.2, smile: 0.9, c3: 0.15 }, 'inOutQuad'],
    [20, { crouch: 130, lean: 50, la: 60, ra: 60, c3: 1 }, 'inCubic'],
    [26, { crouch: 130, lean: 50, pz: 0, c3: 1 }],
    [38, { crouch: 130, lean: 50, pz: 300, lfz: 300, rfz: 300, c3: 1 }, 'inOutCubic'],
    [46, { crouch: 120, lean: 46, pz: 300, lfz: 300, rfz: 300, c3: 0.6 }, 'linear'],
    [56, { crouch: 50, lean: 26, pz: 300, lfz: 300, rfz: 300, c3: 0, eyes: 1.3, mouth: 0.5, smile: 1, lp: 40, la: 60 }, 'outCubic'],
    [70, { ...REST, pz: 300, lfz: 300, rfz: 300 }, 'inOutCubic'],
  ]),
  keyed('capture', 'Ability — Supernatural Capture', 'ability', 90, { anticipation: 20, contact: 36, release: 56 }, [
    [0, REST],
    [20, { crouch: 70, lean: 28, pz: -16, rp: 70, ra: 70, re: 20, wp: 150, wa: 50, c1: 1, lp: 20, la: 120, le: 30, hp: 22, eyes: 1.2, mouth: 0.3, smile: 0.8 }, 'inOutQuad'],
    [36, { crouch: 76, lean: 44, pz: 64, rp: 100, ra: 8, re: 8, wp: 92, wa: 0, lp: 100, la: 10, le: 12, hp: 26, mouth: 1, c2: 1, lfz: 90, rfz: -30 }, 'outQuint'],
    [60, { crouch: 70, lean: 36, pz: 60, c2: 1, wp: 96, mouth: 0.9 }, 'inOutQuad'],
    [90, REST, 'inOutCubic'],
  ]),
  keyed('nightmare', 'Ability — Nightmare Manifestation', 'ability', 96, { anticipation: 24, contact: 40, release: 60 }, [
    [0, REST],
    [24, { crouch: 20, lean: 6, hp: 10, rp: 40, ra: 30, re: 80, lp: 30, la: 40, le: 50, eyes: 1.3 }, 'inOutQuad'],
    [40, { crouch: -8, lean: -10, hp: -22, lp: 78, la: 110, le: 24, rp: 78, ra: 110, re: 24, mouth: 1, smile: 1, eyes: 1.4, c2: 1, py: -8 }, 'outCubic'],
    [70, { crouch: -4, lean: -8, hp: -20, la: 100, ra: 100, c2: 1, mouth: 0.9 }, 'inOutQuad'],
    [96, REST, 'inOutCubic'],
  ]),
  mk('victory', 'Victory — silent cackle', 'emote', 90, true, {}, (t) => {
    const p = loopPhase(t, 90), b = sin(p * TAU * 3);
    return { ...REST, lean: 4, hp: -22, la: 70, ra: 70, lp: 10, rp: 20, re: 30, mouth: 0.8 + 0.2 * b, smile: 1, eyes: 1.2, py: b * 2.5, c2: 0.9, hr: sin(p * TAU) * 6 } as HPose;
  }),
  keyed('defeat', 'Defeat — dragged into the sack', 'emote', 80, { collapse: 26 }, [
    [0, REST], [14, { lean: 28, hp: 26, crouch: 30, eyes: 0.5, c3: 0.1 }, 'outQuad'],
    [40, { lean: 44, hp: 34, crouch: 120, lfz: 30, rfz: -30, rfy: 40, rfp: 60, lp: 30, rp: 30, eyes: 0.2, brow: 0.8, c3: 0.45 }, 'inOutCubic'],
    [80, { lean: 50, hp: 38, crouch: 150, eyes: 0.05, c3: 0.9 }, 'inOutQuad'],
  ]),
];
export const CLIPS: ClipLib<HPose> = Object.fromEntries(clips.map((c) => [c.id, c]));

export const EXPRESSIONS: ExprTable<HPose> = {
  neutral: {},
  angry: { brow: -0.9, eyes: 0.7, mouth: 0.3, smile: -0.2 },
  fearful: { brow: 0.95, eyes: 1.4, mouth: 0.35, smile: -0.6 },
  confident: { brow: -0.2, eyes: 0.9, smile: 0.8 },
  surprised: { brow: 1, eyes: 1.5, mouth: 0.5, smile: 0.1 },
  exhausted: { brow: 0.4, eyes: 0.45, mouth: 0.2, smile: -0.4, hp: 8 },
  injured: { brow: 0.6, eyes: 0.5, mouth: 0.15, smile: -0.4, hr: 8 },
  grin: { brow: -0.35, eyes: 1.1, mouth: 0.4, smile: 1.2 },
};

export const ABILITIES: AbilityDef[] = [
  { id: 'shadow-step', label: 'Shadow Movement — Shadow Step', clip: 'shadow_step', frames: 70, contact: 38, loreStatus: 'proposed', params: { distance: 300 }, description: 'He collapses into his own shadow and slides across the ground as a smear of darkness, re-forming ahead of the prey.' },
  { id: 'sack-capture', label: 'Supernatural Capture — The Hungry Sack', clip: 'capture', frames: 90, contact: 36, loreStatus: 'proposed', params: { range: 380 }, description: 'The sack gapes impossibly wide; black hands and a violet draught pull the target toward the mouth.' },
  { id: 'nightmare-bloom', label: 'Nightmare Manifestation', clip: 'nightmare', frames: 96, contact: 40, loreStatus: 'proposed', params: { figments: 14 }, description: 'Shadows around him fill with clawing figments and unblinking eyes — the target’s fears take shape.' },
];
export const _t = TAU;
