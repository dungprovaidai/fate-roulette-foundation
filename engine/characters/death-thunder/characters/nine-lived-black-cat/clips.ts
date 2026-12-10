// Nine-Lived Black Cat — quadruped animation library (lateral-sequence walk, diagonal trot, rotary gallop, jump/land, combat, signatures).
import { Key, PI2, Pose, TAU, addPose, ease, keyed, lerp } from './util';
import type { ClipDef, ContactFrame } from '../../runtime/types';

export const C0: Pose = {
  rx: 0, ry: 0, rz: 0, yaw: 0, pitch: 0, arch: 0, bend: 0, neck: 40, hp: 0, hy: 0, hr: 0,
  tl: 48, tc: 0.12, tw: 0.2, tside: 0, eU: 1, eS: 0.3, jaw: 0, eyeO: 1, pup: 0.45, whisk: 0, puff: 0, claw: 0,
  flx: 15, fly: 0, frx: 15, fry: 0, hlx: -15, hly: 0, hrx: -15, hry: 0, gv: 0, ghost: 1, lift: 0, blink: 0,
};
const K = (t: number, p: Pose, e?: Key[2]): Key => [t, p, e];
const SIT: Pose = { ry: -8, pitch: -46, neck: 52, hp: 14, flx: 11, frx: 11, hlx: -8, hrx: -8, tl: -6, tc: 0.25, tw: 0.1, arch: 2 };

type Fn = (t: number) => Pose;
function clip(id: string, label: string, category: ClipDef['category'], duration: number, loop: boolean, fn: Fn, contacts?: ContactFrame[]): ClipDef {
  return { id, label, category, duration, loop, contacts, pose: (t) => fn(t) };
}
function kclip(id: string, label: string, category: ClipDef['category'], duration: number, loop: boolean, keys: Key[], opt: { contacts?: ContactFrame[]; amb?: number } = {}): ClipDef {
  const amb = opt.amb ?? 1;
  return clip(id, label, category, duration, loop, (t) => {
    const p = keyed(t, keys, C0);
    const ph = (t / duration) * TAU;
    return addPose(p, { tw: 0.05 * amb, ry: Math.sin(ph * 2) * 0.12 * amb, pitch: Math.sin(ph) * 0.6 * amb });
  }, opt.contacts);
}

/** one paw's cycle: phase in cycles, duty factor, stride, lift height */
const paw = (ph: number, duty: number, stride: number, lift: number, x0: number) => {
  const f = ((ph % 1) + 1) % 1;
  if (f < duty) return { x: x0 + lerp(stride / 2, -stride / 2, f / duty), y: 0 };
  const u = (f - duty) / (1 - duty);
  return { x: x0 + lerp(-stride / 2, stride / 2, ease.inOutCubic(u)), y: Math.sin(u * Math.PI) * lift * (1 - 0.35 * u) };
};
function gait(t: number, T: number, o: { duty: number; stride: number; lift: number; off: [number, number, number, number]; bob: number; arch: number; pitch: number; tw: number; gv: number; neck?: number; tl?: number; hdBob?: number }): Pose {
  const ph = t / T;
  const [oFL, oFR, oHL, oHR] = o.off;
  const fl = paw(ph + oFL, o.duty, o.stride, o.lift, 15), fr = paw(ph + oFR, o.duty, o.stride, o.lift, 15);
  const hl = paw(ph + oHL, o.duty, o.stride, o.lift, -15), hr = paw(ph + oHR, o.duty, o.stride, o.lift, -15);
  const a = ph * TAU;
  return {
    ...C0, flx: fl.x, fly: fl.y, frx: fr.x, fry: fr.y, hlx: hl.x, hly: hl.y, hrx: hr.x, hry: hr.y,
    ry: -Math.abs(Math.sin(a * (o.duty > 0.6 ? 2 : 1))) * -o.bob - o.bob * 0.5, arch: Math.sin(a + 1.2) * o.arch, pitch: Math.sin(a * 2) * o.pitch, bend: Math.sin(a) * (o.duty > 0.6 ? 7 : 2),
    tw: o.tw, tl: o.tl ?? 40, neck: o.neck ?? 36, hp: Math.sin(a * 2 + 0.6) * (o.hdBob ?? 3), gv: o.gv,
  };
}

const air = { fly: 0 };
void air; void PI2;

export const CAT_CLIPS: Record<string, ClipDef> = Object.fromEntries([
  kclip('idle', 'Idle — poised stance', 'idle', 120, true, [K(0, { tw: 0.2 }), K(40, { hy: 14, hp: 3, tl: 54, eU: 0.8, pup: 0.4 }), K(70, { hy: -12, hp: -2, tl: 44, blink: 1 }), K(120, {})]),
  kclip('breathe', 'Ambient — seated, tail wrap & breath', 'idle', 150, true, [K(0, { ...SIT }), K(50, { ...SIT, hy: -18, hp: 18, eU: 0.7, tc: 0.35 }), K(100, { ...SIT, hy: 12, ry: -7.6, tl: -2, blink: 1 }), K(150, { ...SIT })]),
  clip('walk', 'Walk — lateral sequence', 'locomotion', 36, true, (t) => gait(t, 36, { duty: 0.7, stride: 15, lift: 3.4, off: [0.25, 0.75, 0, 0.5], bob: 0.5, arch: 1.5, pitch: 0.6, tw: 0.35, gv: 15 * 1 / (0.7 * 36) })),
  clip('trot', 'Trot — diagonal pairs', 'locomotion', 22, true, (t) => gait(t, 22, { duty: 0.52, stride: 22, lift: 4.2, off: [0, 0.5, 0.5, 0], bob: 0.9, arch: 2, pitch: 1.2, tw: 0.5, gv: 22 / (0.52 * 22), tl: 56 })),
  clip('run', 'Run — rotary gallop', 'locomotion', 18, true, (t) => ({ ...gait(t, 18, { duty: 0.4, stride: 38, lift: 8, off: [0.45, 0.55, 0, 0.1], bob: 2.2, arch: 12, pitch: 7, tw: 0.2, gv: 38 / (0.4 * 18), neck: 28, tl: 18, hdBob: 8 }), tc: 0.05 })),
  kclip('turn', 'Turn — head leads, body follows', 'locomotion', 34, false, [K(0, {}), K(8, { hy: 38, hp: 3, eU: 1, bend: 10 }), K(22, { yaw: 120, hy: 10, bend: 16, flx: 8, hlx: -20 }, 'inOutCubic'), K(34, { yaw: 180, hy: 0, bend: 0 }, 'outCubic')]),
  kclip('alert', 'Alert — freeze, ears forward, paw lifted', 'idle', 60, false, [K(0, {}), K(5, { ry: -3, pitch: 6, hp: 8, eU: 1 }), K(14, { ry: 3, pitch: -6, neck: 58, hp: -14, hy: 12, fry: 6, frx: 20, pup: 0.28, whisk: 1, eU: 1, tl: 60 }, 'outBack'), K(36, { hy: -14 }), K(60, { hy: 0 })]),
  kclip('ready', 'Ready — hunting crouch, hip wiggle', 'idle', 50, true, [
    K(0, { ry: -9, pitch: 8, neck: 20, hp: 6, flx: 18, frx: 18, hlx: -14, hrx: -14, tl: 8, tc: 0.05, eU: 0.7, pup: 0.9, bend: 5, whisk: 1 }),
    K(12, { bend: -6, tw: 0.8 }), K(25, { bend: 5, ry: -10 }), K(38, { bend: -6 }), K(50, { bend: 5 }),
  ]),
  kclip('attack_swat', 'Basic attack — rearing claw swat', 'attack', 30, false, [
    K(0, { ...C0 }), K(7, { ry: -2, pitch: -30, neck: 55, hp: 10, fry: 15, frx: 6, claw: 1, flx: 16, eU: 0.5, jaw: 0.3 }, 'outCubic'),
    K(12, { ry: -1, pitch: -34, fry: 12, frx: 32, claw: 1, hp: 16, jaw: 0.6, pup: 0.8 }, 'snap'), K(18, { frx: 28, fry: 8, claw: 1 }), K(30, { ...C0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 12, kind: 'weapon-contact', socket: 'pawFR', note: 'swat contact' }], amb: 0.2 }),
  kclip('attack_pounce', 'Secondary attack — stalk and pounce', 'attack', 46, false, [
    K(0, { ry: -9, pitch: 8, neck: 20, flx: 18, frx: 18, hlx: -14, hrx: -14, tl: 8, eU: 0.7, pup: 0.9, bend: 4 }), K(9, { bend: -5, ry: -10 }), K(15, { ry: -12, pitch: 14, hlx: -18, hrx: -18, hly: 0 }, 'outQuad'),
    K(21, { rx: 26, ry: 14, pitch: -16, neck: 40, hlx: -26, hly: 8, hrx: -26, hry: 8, flx: 30, fly: 14, frx: 30, fry: 14, arch: -6, claw: 1, jaw: 0.4, tl: 20, hp: 8 }, 'outCubic'),
    K(27, { rx: 52, ry: 2, pitch: 14, hlx: -10, hly: 4, hrx: -10, hry: 4, flx: 38, fly: 1, frx: 38, fry: 1, arch: 4, claw: 1 }, 'inQuad'),
    K(31, { rx: 56, ry: -6, pitch: 10, hlx: -14, hly: 0, hrx: -14, hry: 0, flx: 36, fly: 0, frx: 36, fry: 0, claw: 1 }, 'outQuad'), K(46, { rx: 56, ry: 0, pitch: 0, flx: 15, frx: 15, hlx: -15, hrx: -15, claw: 0, hp: 0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 27, kind: 'landing', socket: 'pawFL', note: 'forepaws strike' }], amb: 0.1 }),
  kclip('attack_heavy', 'Heavy attack — leaping double-claw rake', 'attack', 62, false, [
    K(0, { ...C0 }), K(10, { ry: -11, pitch: 10, neck: 24, flx: 18, frx: 18, hlx: -15, hrx: -15, tl: 10, eU: 0.4, pup: 1, jaw: 0.3 }, 'outQuad'),
    K(20, { rx: 30, ry: 28, pitch: -34, neck: 52, hlx: -30, hly: 12, hrx: -30, hry: 12, flx: 28, fly: 36, frx: 28, fry: 36, arch: -10, claw: 1, jaw: 0.8, hp: 6, tl: 24 }, 'outCubic'),
    K(30, { rx: 62, ry: 24, pitch: 18, flx: 40, fly: 18, frx: 40, fry: 18, hlx: -22, hly: 14, hrx: -22, hry: 14, arch: 8, jaw: 0.9, claw: 1 }, 'snap'),
    K(38, { rx: 88, ry: 2, pitch: 12, flx: 36, fly: 0, frx: 36, fry: 0, hlx: -12, hly: 2, hrx: -12, hry: 2, claw: 1 }, 'inQuad'), K(44, { rx: 92, ry: -8, pitch: 10, flx: 34, frx: 34, hlx: -16, hrx: -16, claw: 0 }, 'outQuad'),
    K(62, { rx: 92, ry: 0, pitch: 0, flx: 15, frx: 15, hlx: -15, hrx: -15, jaw: 0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 30, kind: 'weapon-contact', socket: 'pawFL', note: 'rake contact' }, { frame: 38, kind: 'landing', socket: 'groundAnchor' }], amb: 0.1 }),
  kclip('dodge', 'Dodge — flinch and sidestep leap', 'defense', 26, false, [
    K(0, { ...C0 }), K(4, { ry: -6, pitch: 6, bend: 8, eU: 0.3, eyeO: 0.7 }), K(11, { rz: -24, rx: -10, ry: 10, bend: -22, arch: 10, hlx: -22, hrx: -22, hly: 6, hry: 6, flx: 22, frx: 22, fly: 7, fry: 7, ghost: 0.7, tl: 70 }, 'outCubic'),
    K(19, { rz: -30, rx: -12, ry: -4, bend: -10, fly: 0, fry: 0, hly: 0, hry: 0, ghost: 1 }, 'inQuad'), K(26, { rz: -30, rx: -12, ry: 0, bend: 0 }, 'outQuad'),
  ], { amb: 0.1 }),
  kclip('defend', 'Defense — arched hiss, bottle-brush tail', 'defense', 40, true, [
    K(0, { puff: 0.55, arch: 12, pitch: 3, ry: 3, neck: 22, hp: 8, eU: 0.15, eS: 1, jaw: 0.9, pup: 1, eyeO: 1.15, tl: 78, tc: -0.04, tw: 0.9, whisk: 1, flx: 18, frx: 18, hlx: -18, hrx: -18, bend: 4, claw: 1 }),
    K(10, { bend: -4, hy: 4 }), K(20, { bend: 4, jaw: 0.7, hy: -4 }), K(30, { bend: -4, jaw: 0.95 }), K(40, { bend: 4, jaw: 0.9 }),
  ]),
  kclip('hit', 'Hit reaction — yelp and recoil', 'reaction', 22, false, [
    K(0, { ...C0 }), K(2, { rx: -9, ry: 4, pitch: -8, arch: 6, neck: 50, hp: -12, eyeO: 0.15, eU: 0, jaw: 0.8, puff: 0.35, tl: 80, ghost: 0.8, flx: 12, hlx: -20 }, 'outQuart'),
    K(8, { rx: -12, ry: 0, eyeO: 0.4, jaw: 0.4 }, 'outQuad'), K(22, { ...C0, rx: -8 }, 'inOutCubic'),
  ], { amb: 0.1 }),
  kclip('injured', 'Injured — limping, head low', 'reaction', 90, true, [
    K(0, { ry: -3, pitch: 8, neck: 12, hp: 14, fly: 7, flx: 12, eU: 0.1, eyeO: 0.55, tl: 4, tc: 0.02, tw: 0.05, pup: 0.7, bend: 3 }), K(45, { ry: -4, pitch: 10, hp: 18, fly: 6, bend: -3, eyeO: 0.45 }), K(90, { ry: -3, pitch: 8, hp: 14, fly: 7, bend: 3, eyeO: 0.55 }),
  ]),
  kclip('life_sacrifice', 'Signature — life sacrifice', 'signature', 90, false, [
    K(0, { ...C0 }), K(14, { ry: -3, pitch: -14, neck: 56, hp: -12, eU: 1, eyeO: 1.15, pup: 0.3, tl: 62 }, 'outCubic'),
    K(30, { ry: 2, pitch: -24, neck: 62, hp: -18, arch: 3, frx: 24, fry: 3, flx: 18, eyeO: 1.3, jaw: 0.2, tl: 70, tw: 0.4, ghost: 0.85 }, 'outBack'), K(56, { pitch: -20, ry: 1, frx: 20, fry: 0, ghost: 0.95 }), K(90, { ...C0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 30, kind: 'release', socket: 'lifeRing', note: 'life released' }] }),
  kclip('protective_teleport', 'Signature — protective teleportation', 'signature', 74, false, [
    K(0, { ...C0 }), K(12, { ry: -10, pitch: 8, neck: 24, flx: 18, frx: 18, hlx: -14, hrx: -14, eU: 0.5, pup: 1 }, 'outQuad'), K(15, { ry: -11, ghost: 0.5 }), K(17, { ghost: 0 }, 'linear'),
    K(18, { rx: 78, ghost: 0, ry: -10 }, 'hold'), K(21, { rx: 78, ghost: 1, ry: 2, pitch: -10, neck: 50, hp: -8 }, 'outCubic'), K(32, { rx: 78, ry: -4, pitch: 6, flx: 20, frx: 20, hlx: -16, hrx: -16, puff: 0.3, jaw: 0.5, eU: 0.2, eS: 1, pup: 0.9, claw: 1, tl: 74, tw: 0.6 }, 'outBack'),
    K(58, { rx: 78, puff: 0.25, ry: -2 }), K(74, { rx: 78, puff: 0, jaw: 0, claw: 0, ry: 0, pitch: 0, neck: 40, flx: 15, frx: 15, hlx: -15, hrx: -15, eU: 1, eS: 0.3, pup: 0.45, tl: 48, tw: 0.2 }, 'inOutCubic'),
  ], { contacts: [{ frame: 17, kind: 'effect', socket: 'chest', note: 'vanish' }, { frame: 21, kind: 'effect', socket: 'chest', note: 'arrive' }] }),
  kclip('supernatural_luck', 'Signature — supernatural luck', 'signature', 90, false, [
    K(0, { ...C0 }), K(14, { pitch: -18, ry: -2, neck: 54, hp: -10, eU: 1, flx: 16, fry: 14, frx: 22, pup: 0.35, tl: 66, tc: 0.35, eyeO: 1.1 }, 'outCubic'),
    K(40, { fry: 16, frx: 26, rx: -4, ry: 3, pitch: -22, ghost: 0.9, tw: 0.6 }, 'outBack'), K(52, { rx: -10, ry: -3, pitch: 4, bend: 6, fry: 0, frx: 15 }, 'outQuad'), K(70, { rx: -6, bend: 0, pitch: -12, fry: 8 }), K(90, { ...C0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 40, kind: 'effect', socket: 'chest', note: 'misfortune deflected' }] }),
  kclip('jump', 'Jump — crouch, leap, reach, land', 'locomotion', 56, false, [
    K(0, { ...C0 }), K(8, { ry: -10, pitch: 10, neck: 22, flx: 18, frx: 18, hlx: -14, hrx: -14, tl: 8, eU: 0.7 }, 'outQuad'),
    K(14, { rx: 14, ry: 14, pitch: -26, neck: 50, hlx: -27, hly: 6, hrx: -27, hry: 6, flx: 28, fly: 16, frx: 28, fry: 16, arch: -8, tl: 18 }, 'snap'),
    K(23, { rx: 36, ry: 28, pitch: -4, hlx: -24, hly: 12, hrx: -24, hry: 12, flx: 30, fly: 14, frx: 30, fry: 14, arch: -4, tl: 30 }, 'outQuad'),
    K(32, { rx: 58, ry: 12, pitch: 20, flx: 34, fly: 2, frx: 34, fry: 2, hlx: -18, hly: 10, hrx: -18, hry: 10, arch: 6, neck: 30 }, 'inQuad'),
    K(36, { rx: 66, ry: -2, pitch: 14, flx: 32, fly: 0, frx: 32, fry: 0, hlx: -14, hly: 0, hrx: -14, hry: 0 }, 'inQuad'),
    K(42, { rx: 68, ry: -9, pitch: 12, flx: 26, frx: 26, hlx: -12, hrx: -12, arch: 8, neck: 22 }, 'outQuad'), K(56, { ...C0, rx: 68 }, 'inOutCubic'),
  ], { contacts: [{ frame: 8, kind: 'effect', socket: 'groundAnchor', note: 'push-off' }, { frame: 34, kind: 'landing', socket: 'pawFL', note: 'forepaw touchdown' }, { frame: 36, kind: 'landing', socket: 'pawHL', note: 'hind touchdown' }], amb: 0 }),
  kclip('land', 'Landing — forepaws first, spine absorbs', 'locomotion', 34, false, [
    K(0, { ry: 16, pitch: 20, flx: 32, fly: 8, frx: 32, fry: 8, hlx: -18, hly: 12, hrx: -18, hry: 12, neck: 30, arch: 4 }), K(5, { ry: 2, flx: 32, fly: 0, frx: 32, fry: 0, hly: 5, hry: 5 }, 'inQuad'),
    K(9, { ry: -8, pitch: 12, hly: 0, hry: 0, arch: 10, neck: 20, flx: 26, frx: 26, hlx: -14, hrx: -14 }, 'outQuad'), K(18, { ry: -3, pitch: 4, arch: 3, flx: 18, frx: 18 }), K(34, { ...C0 }, 'inOutCubic'),
  ], { contacts: [{ frame: 5, kind: 'landing', socket: 'pawFL' }, { frame: 7, kind: 'landing', socket: 'pawHL' }], amb: 0 }),
  kclip('victory', 'Victory — smug seated tail curl', 'emote', 100, true, [
    K(0, { ...SIT, neck: 60, hp: -4, eyeO: 0.4, pup: 0.5, jaw: 0, tl: 30, tc: 0.4, whisk: 1, ry: -7 }), K(35, { hp: 4, eyeO: 0.3, tl: 36, ry: -7.6 }), K(70, { hp: -6, eyeO: 0.45, tl: 28 }), K(100, { hp: -4, eyeO: 0.4, tl: 30 }),
  ]),
  clip('retreat', 'Retreat — spin and bolt away', 'emote', 44, false, (t) => {
    if (t < 8) return keyed(t, [K(0, {}), K(8, { yaw: 40, ry: -8, pitch: 6, neck: 22, bend: 14, tl: 30, eU: 0.2 })], C0);
    const g = gait(t, 16, { duty: 0.4, stride: 38, lift: 8, off: [0.45, 0.55, 0, 0.1], bob: 2.2, arch: 12, pitch: 7, tw: 0.2, gv: 0, neck: 28, tl: 18, hdBob: 6 });
    const u = Math.min(1, (t - 8) / 36);
    return { ...g, yaw: lerp(40, 180, Math.min(1, (t - 8) / 6)), rx: -ease.inQuad(u) * 150 * 0.0 - u * 90, ghost: 1 - Math.max(0, u - 0.6) * 2.4, eU: 0.2 };
  }),
  kclip('faint', 'Defeat — collapses onto its side', 'emote', 70, false, [
    K(0, { ...C0 }), K(14, { ry: -8, pitch: 8, neck: 10, hp: 16, flx: 12, frx: 12, eyeO: 0.4, eU: 0, tl: 2 }, 'outQuad'), K(40, { ry: -17, pitch: 4, neck: 0, hp: 22, eyeO: 0.05, flx: 6, frx: 20, hlx: -20, hrx: -8, bend: 14, tl: -6, jaw: 0.15, eU: 0, tw: 0, puff: 0 }, 'inCubic'), K(70, { ry: -18, eyeO: 0.02, jaw: 0.1 }),
  ], { amb: 0 }),
].map((c) => [c.id, c]));
