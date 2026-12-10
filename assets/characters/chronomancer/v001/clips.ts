// Chronomancer animation library — unhurried, precise, ceremonial; when it speeds up it is deliberate, never frantic.
import { HPose, K, REST, gait, keys } from '../../../../engine/studio/humanoid';
import { Clip } from '../../../../engine/studio/character';

const w2 = Math.PI * 2;
const STAFF: Partial<HPose> = { py: -0.02, lean: 1, twist: 4, hipYaw: -2, hp: 2, rhx: 0.2, rhy: -0.74, rhz: 0.14, wp: 87, wy: 0, wr: 0, grip: 0, lhx: 0.28, lhy: -0.5, lhz: 0.26, lfz: 0.12, rfz: 0.12, lfx: 0.06, rfx: -0.04 };
const CAST: Partial<HPose> = { py: -0.07, lean: 4, twist: 22, hipYaw: -12, lfx: 0.22, rfx: -0.2, lfz: 0.16, rfz: 0.2, rhx: 0.42, rhy: -0.42, rhz: 0.12, wp: 52, wy: 4, lhx: 0.55, lhy: -0.05, lhz: 0.15 };
const mk = (id: string, label: string, dur: number, loop: boolean, pose: (t: number) => HPose, o: Partial<Clip> = {}): Clip => ({ id, label, dur, loop, pose, ...o });
const K0 = (t: number, ks: K[]) => keys(t, ks);

export const clips: Clip[] = [
  mk('idle', 'Idle — staff planted, watchful', 3.4, true, (t) => K0(t, [[0, STAFF], [1.7, { ...STAFF, lean: 2.4, hp: 5, hy: -8, lhy: -0.46, lhx: 0.3, hr: 3, py: -0.03 }, 'sine'], [3.4, STAFF, 'sine']])),
  mk('breathe', 'Ambient — breath and ring drift', 4, true, (t) => ({ ...REST, ...STAFF, lean: 1 + 0.9 * Math.sin(t * w2 / 4), hp: 2 + 1.5 * Math.sin(t * w2 / 4 + 0.5), py: -0.02 - 0.004 * Math.sin(t * w2 / 4) }), { tags: ['ambient'] }),
  mk('walk', 'Walk — gliding, staff tap', 1.4, true, (t) => gait(t / 1.4, { stride: 0.2, lift: 0.08, duty: 0.66, bob: 0.012, arm: 0.1, lean: 3, sway: 4, twist: 0.5, vel: 50 }, { ...STAFF, lhx: 0.28 + 0.08 * Math.sin(t * w2 / 1.4), rhx: 0.24 }), { rootSpeed: 50, contacts: [{ t: 0, id: 'footL' }, { t: 0.7, id: 'footR' }] }),
  mk('run', 'Run — robes streaming, staff carried', 0.62, true, (t) => gait(t / 0.62, { stride: 0.4, lift: 0.24, duty: 0.4, bob: 0.05, arm: 0.5, lean: 14, sway: 7, twist: 0.9, run: true, vel: 250 }, { rhx: 0.4, rhy: -0.45, wp: 30, wy: 0, lhy: -0.5, hp: 8 }), { rootSpeed: 250, contacts: [{ t: 0.1, id: 'footL' }, { t: 0.41, id: 'footR' }] }),
  mk('turn', 'Turn — sweeping pivot', 0.9, false, (t) => K0(t, [[0, STAFF], [0.3, { ...STAFF, spin: 40, hy: 30, py: -0.05 }, 'io'], [0.7, { ...STAFF, spin: 172 }, 'snap'], [0.9, { ...STAFF, spin: 180 }, 'out']]), { contacts: [{ t: 0.7, id: 'pivot' }] }),
  mk('alert', 'Alert — eyes flick to the future', 1.6, false, (t) => K0(t, [[0, STAFF], [0.25, { ...CAST, hy: 22, eyes: 0.4, raise: 0.5, lean: 6 }, 'snap'], [0.8, { hy: -18 }, 'io'], [1.6, { ...CAST, hy: 0, eyes: 0 }, 'io']]), { face: 'foresight' }),
  mk('ready', 'Ready stance — casting guard', 0.9, true, (t) => { const b = Math.sin(t * w2 / 0.9); return { ...REST, ...CAST, py: -0.07 + 0.008 * b, wp: 52 + 3 * b, lhy: -0.05 + 0.03 * b, hr: 2 * b }; }, { face: 'confident' }),
  mk('sandbolt', 'Basic attack — sandbolt thrust', 1.0, false, (t) => K0(t, [
    [0, CAST], [0.3, { py: -0.1, lean: 0, twist: 38, hipYaw: -22, rhx: 0.1, rhy: -0.3, rhz: 0.3, wp: 50, wy: 6, lfx: 0.16, rfx: -0.26 }, 'io'],
    [0.46, { py: -0.1, lean: 12, twist: -8, hipYaw: 8, rhx: 0.9, rhy: -0.08, rhz: 0.06, wp: 6, wy: 0, lfx: 0.44, rfx: -0.24, lhx: 0.9, lhy: 0.0, lhz: 0.1, mouth: 0.3 }, 'in'],
    [0.62, { lean: 14, rhx: 0.95 }, 'out'], [1.0, CAST, 'io']]), { contacts: [{ t: 0.46, id: 'hit' }, { t: 0.46, id: 'release' }], trail: [0.32, 0.6], face: 'angry', tags: ['attack'] }),
  mk('ringwhip', 'Secondary attack — ring-whip sweep', 1.2, false, (t) => K0(t, [
    [0, CAST], [0.35, { py: -0.1, twist: 60, hipYaw: -34, rhx: 0.0, rhy: -0.5, rhz: 0.4, wp: 20, wy: 90, lhx: 0.3, lhy: 0.5, lhz: 0.5, lfx: 0.2, rfx: -0.3 }, 'io'],
    [0.56, { py: -0.1, twist: -42, hipYaw: 26, rhx: 0.8, rhy: -0.3, rhz: 0.1, wp: 10, wy: -70, lhx: 0.7, lhy: 0.1, lhz: -0.1, lfx: 0.5, rfx: -0.26, lean: 8 }, 'in'],
    [0.76, { twist: -52, wy: -86 }, 'out'], [1.2, CAST, 'io']]), { contacts: [{ t: 0.56, id: 'hit' }], trail: [0.38, 0.8], face: 'angry', tags: ['attack'] }),
  mk('hourfall', 'Heavy attack — hourfall slam', 1.6, false, (t) => K0(t, [
    [0, CAST], [0.6, { py: -0.02, lean: -6, rhx: 0.3, rhy: 0.8, rhz: 0.1, wp: 80, lhx: 0.4, lhy: 0.7, lhz: 0.1, lfx: 0.1, rfx: -0.1, hp: -8, mouth: 0.4 }, 'io'],
    [0.88, { py: -0.2, lean: 22, rhx: 0.7, rhy: -0.55, rhz: 0, wp: -50, lhx: 0.7, lhy: -0.4, lfx: 0.42, rfx: -0.26, mouth: 0.8, hp: 8 }, 'in'],
    [1.1, { py: -0.22, lean: 24 }, 'out'], [1.6, CAST, 'io']]), { contacts: [{ t: 0.88, id: 'hit' }, { t: 0.88, id: 'footL' }], trail: [0.62, 0.95], face: 'angry', tags: ['attack', 'heavy'] }),
  mk('blink', 'Dodge — blink-step', 0.7, false, (t) => K0(t, [[0, CAST], [0.14, { ...CAST, py: -0.14, lean: 12 }, 'io'], [0.3, { ...CAST, px: -0.5, py: -0.02, lean: -5, lfy: 0.12, rfy: 0.1, eyes: 0.3, hr: 8 }, 'snap'], [0.7, { ...CAST, px: -0.5 }, 'out']]), { contacts: [{ t: 0.3, id: 'blink' }], tags: ['evade'] }),
  mk('defend', 'Defense — rings contract, staff guard', 0.9, false, (t) => K0(t, [[0, CAST], [0.14, { ...CAST, py: -0.1, lean: 8, twist: 0, rhx: 0.55, rhy: -0.05, wp: 20, wy: 72, lhx: 0.55, lhy: 0.15, lhz: 0.05 }, 'snap'], [0.3, { lean: 3, px: -0.05 }, 'hit'], [0.9, { py: -0.08, lean: 5 }, 'io']]), { contacts: [{ t: 0.3, id: 'block' }] }),
  mk('hit', 'Hit reaction — time stutters', 0.7, false, (t) => K0(t, [[0, CAST], [0.08, { ...CAST, px: -0.12, lean: -10, hp: -10, hr: 14, eyes: -0.6, mouth: 0.5, rhx: 0.2, wp: 70, brow: 0.6 }, 'snap'], [0.3, { px: -0.08, lean: 6, hp: 5 }, 'out'], [0.7, CAST, 'io']]), { face: 'injured', tags: ['reaction'] }),
  mk('injured', 'Injured — leaning on the staff', 2.6, true, (t) => { const b = Math.sin(t * w2 / 2.6); return { ...REST, ...STAFF, py: -0.08, lean: 16 + 2 * b, side: 5, hp: 12, hr: 8, rhx: 0.1, rhy: -0.66, lhx: 0.3, lhy: -0.35, lhz: -0.1, lfx: 0.18, rfx: -0.08, eyes: -0.3, mouth: 0.25 }; }, { face: 'injured', tags: ['state'] }),
  mk('freeze', 'Signature — localized time freeze', 3.0, false, (t) => K0(t, [[0, CAST], [0.5, { ...CAST, py: -0.06, lean: 2, rhx: 0.55, rhy: 0.1, wp: 40, lhx: 0.9, lhy: 0.2, lhz: 0.05, hp: -3, eyes: 0.2 }, 'io'], [0.9, { lhx: 0.95, lhy: 0.25, lean: 5, mouth: 0.2 }, 'snap'], [2.3, { lhy: 0.26, hr: 2 }, 'sine'], [3.0, CAST, 'io']]), { face: 'foresight', tags: ['signature'] }),
  mk('rewind', 'Signature — rewind illusion', 2.6, false, (t) => K0(t, [[0, CAST], [0.5, { ...CAST, py: -0.05, lean: -2, rhx: 0.6, rhy: -0.1, lhx: 0.3, lhy: -0.2, lhz: 0.4, wp: 30, twist: 28 }, 'io'], [1.0, { twist: -16, lhx: 0.7, lhy: 0.1, lhz: 0.3, lean: 2, hy: -14 }, 'io'], [1.6, { twist: 30, lhx: 0.2, lhy: -0.1, hy: 10 }, 'io'], [2.6, CAST, 'io']]), { face: 'foresight', tags: ['signature'] }),
  mk('accelerate', 'Signature — temporal acceleration', 2.4, false, (t) => K0(t, [[0, CAST], [0.3, { ...CAST, py: -0.12, lean: 8, rhx: 0.5, rhy: -0.2, wp: 20, lhx: 0.6, lhy: 0.1, mouth: 0.3 }, 'io'], [0.55, { py: -0.1, lean: 14, twist: -26, rhx: 0.9, rhy: -0.05, wp: 4 }, 'in'], [0.8, { twist: 30, rhx: 0.2, rhy: -0.3, wp: 40, lean: 5 }, 'snap'], [1.05, { twist: -30, rhx: 0.95, rhy: -0.1, lean: 14, wp: 2 }, 'in'], [1.4, { twist: 0, rhx: 0.5, lean: 6, wp: 40 }, 'out'], [2.4, CAST, 'io']]), { face: 'foresight', trail: [0.4, 1.2], tags: ['signature'] }),
  mk('victory', 'Victory — checks the pocket watch', 2.4, false, (t) => K0(t, [[0, CAST], [0.7, { ...STAFF, lhx: 0.2, lhy: -0.1, lhz: -0.2, hp: 18, lean: 4, smile: 0.4, eyes: -0.3 }, 'io'], [1.7, { hp: 16 }, 'sine'], [2.4, { ...STAFF, smile: 0.3 }, 'io']]), { face: 'confident', tags: ['finish'] }),
  mk('defeat', 'Defeat — kneels, rings dim', 2.2, false, (t) => K0(t, [[0, CAST], [0.6, { py: -0.3, lean: 14, hp: 12, eyes: -0.5 }, 'io'], [1.4, { py: -0.52, lean: 24, hp: 22, lfx: 0.38, rfx: -0.36, rfy: 0.16, rfp: 40, rhx: 0.1, rhy: -0.62, wp: 84, lhx: 0.2, lhy: -0.5, eyes: -0.8 }, 'io'], [2.2, { hp: 28 }, 'sine']]), { face: 'exhausted', tags: ['finish'] }),
];
