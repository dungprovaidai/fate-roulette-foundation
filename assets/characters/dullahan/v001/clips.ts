// Dullahan animation library — heavy, relentless, ritual. On foot: slow lumbering inevitability with sudden brutal arcs.
// Mounted: gait-driven spectral warhorse (walk/gallop/rear) with the rider's body reacting to the horse's pitch.
import { HPose, K, REST, gait, keys } from '../../../../engine/studio/humanoid';
import { Clip } from '../../../../engine/studio/character';
import { QPose } from '../../../../engine/studio/quadruped';

const STAND: Partial<HPose> = { py: -0.03, lean: -1, twist: 6, hipYaw: -3, rhx: 0.12, rhy: -0.9, rhz: 0.12, wp: 84, wy: 0, grip: 0, lhx: 0.28, lhy: -0.58, lhz: 0.2, lfz: 0.14, rfz: 0.14, hp: 3, hy: 0, eyes: 0 };
const READY: Partial<HPose> = { py: -0.12, lean: 6, twist: 28, hipYaw: -16, lfx: 0.3, rfx: -0.28, lfz: 0.2, rfz: 0.24, rhx: 0.3, rhy: -0.48, rhz: 0.1, wp: 24, wy: -6, grip: 1, lhx: 0.5, lhy: -0.1, lhz: 0.1 };
// mounted rider base: seated, glaive upright at the right stirrup, head hung from the left fist
const SEAT: Partial<HPose> = { py: -0.43, lean: 3, hp: 0, lfx: 0.12, rfx: 0.12, lfy: 0.07, rfy: 0.07, lfz: 0.28, rfz: 0.28, lfp: -6, rfp: -6, rhx: 0.35, rhy: -0.55, rhz: 0.16, wp: 80, wy: 0, grip: 0, lhx: 0.38, lhy: -0.5, lhz: 0.22, twist: 4, hipYaw: 0 };
const mk = (id: string, label: string, dur: number, loop: boolean, pose: (t: number) => HPose, o: Partial<Clip> = {}): Clip => ({ id, label, dur, loop, pose, ...o });
const K0 = (t: number, ks: K[]) => keys(t, ks);
const Q = (o: Partial<QPose>) => o;
const w2 = Math.PI * 2;

export const clips: Clip[] = [
  mk('idle', 'Idle — glaive planted, head swinging', 3.2, true, (t) => K0(t, [[0, { ...STAND, hr: 0 }], [1.6, { py: -0.045, lean: 1, hp: 6, hy: 4, lhy: -0.56, hr: 3 }, 'sine'], [3.2, { ...STAND, hr: 0 }, 'sine']])),
  mk('breathe', 'Ambient — cold sway', 3.6, true, (t) => ({ ...REST, ...STAND, lean: -1 + 0.8 * Math.sin(t * w2 / 3.6), hr: 2.5 * Math.sin(t * w2 / 3.6 + 1), hy: 3 * Math.sin(t * w2 / 7.2), py: -0.03 - 0.004 * Math.sin(t * w2 / 3.6) }), { tags: ['ambient'] }),
  mk('walk', 'Walk — inexorable stride', 1.5, true, (t) => gait(t / 1.5, { stride: 0.26, lift: 0.1, duty: 0.64, bob: 0.018, arm: 0.2, lean: 1, sway: 5, twist: 0.8, vel: 60 }, { ...STAND, lhx: 0.3 + 0.08 * Math.sin(t * w2 / 1.5), hr: 6 * Math.sin(t * w2 / 1.5) }), { rootSpeed: 60, contacts: [{ t: 0, id: 'footL' }, { t: 0.75, id: 'footR' }] }),
  mk('run', 'Run — pursuit lope', 0.74, true, (t) => gait(t / 0.74, { stride: 0.46, lift: 0.26, duty: 0.4, bob: 0.06, arm: 0.5, lean: 12, sway: 8, twist: 0.9, run: true, vel: 260 }, { rhx: 0.35, rhy: -0.4, wp: 14, wy: -2, ws: 16, grip: 0, lhx: 0.3, lhy: -0.55, hr: 8 * Math.sin(t * w2 / 0.74), hp: 10 }), { rootSpeed: 260, contacts: [{ t: 0.1, id: 'footL' }, { t: 0.47, id: 'footR' }] }),
  mk('turn', 'Turn — slow pivot, head follows', 1.1, false, (t) => K0(t, [[0, STAND], [0.4, { ...STAND, py: -0.07, spin: 40, hy: 28, lean: 3 }, 'io'], [0.8, { ...STAND, spin: 170, hy: -10 }, 'in'], [1.1, { ...STAND, spin: 180, hy: 0 }, 'out']]), { contacts: [{ t: 0.8, id: 'pivot' }] }),
  mk('alert', 'Alert — the head scans', 1.8, false, (t) => K0(t, [[0, STAND], [0.3, { ...STAND, lhx: 0.5, lhy: -0.2, lhz: 0.3, hr: -8, hy: -20, lean: 3, brow: -0.5, eyes: 0.3 }, 'snap'], [1.0, { lhy: -0.15, hy: 22, hr: 6 }, 'io'], [1.8, { ...READY, lhx: 0.4, lhy: -0.35 }, 'io']]), { face: 'angry' }),
  mk('ready', 'Ready stance — glaive couched', 0.9, true, (t) => { const b = Math.sin(t * w2 / 0.9); return { ...REST, ...READY, py: -0.12 + 0.012 * b, wp: 24 + 2 * b, hr: 3 * b, lhx: 0.34, lhy: -0.5, grip: 0.6 }; }, { face: 'confident' }),
  mk('slash', 'Basic attack — reaping slash', 1.2, false, (t) => K0(t, [
    [0, { ...READY, lhx: 0.34, lhy: -0.5, grip: 0.7 }],
    [0.4, { py: -0.16, lean: 3, twist: 60, hipYaw: -34, rhx: 0.1, rhy: -0.2, rhz: 0.5, wp: 6, wy: 100, ws: -10, lfx: 0.22, rfx: -0.34, grip: 0.8, hp: 10 }, 'io'],
    [0.62, { py: -0.2, lean: 14, twist: -38, hipYaw: 22, rhx: 0.6, rhy: -0.28, rhz: 0.2, wp: 8, wy: -78, ws: 14, lfx: 0.56, rfx: -0.3, hr: -10, mouth: 0.5 }, 'in'],
    [0.8, { twist: -46, wy: -96, lean: 16 }, 'out'], [1.2, { ...READY }, 'io']]), { contacts: [{ t: 0.62, id: 'hit' }, { t: 0.62, id: 'footL' }], trail: [0.42, 0.85], face: 'angry', tags: ['attack'] }),
  mk('backslash', 'Secondary attack — rising back-cut', 1.2, false, (t) => K0(t, [
    [0, READY],
    [0.35, { py: -0.26, lean: 12, twist: -34, rhx: 0.4, rhy: -0.8, rhz: 0.3, wp: -34, wy: -50, ws: -6, lfx: 0.3, rfx: -0.3 }, 'io'],
    [0.58, { py: -0.14, lean: 6, twist: 48, hipYaw: -26, rhx: 0.5, rhy: 0.35, rhz: 0.1, wp: 62, wy: 40, ws: 12, lfx: 0.5, hr: 10, mouth: 0.4 }, 'in'],
    [0.78, { wp: 80, wy: 20, rhy: 0.55, lean: 3 }, 'out'], [1.2, READY, 'io']]), { contacts: [{ t: 0.58, id: 'hit' }], trail: [0.38, 0.8], face: 'angry', tags: ['attack'] }),
  mk('cleave', 'Heavy attack — overhead gravefall', 1.6, false, (t) => K0(t, [
    [0, READY],
    [0.55, { py: -0.1, lean: -8, twist: 10, rhx: 0.35, rhy: 0.75, rhz: 0.15, wp: 76, wy: 0, ws: -14, grip: 1, lhx: 0.4, lhy: 0.55, lhz: 0.1, lfx: 0.16, rfx: -0.16, hp: -10 }, 'io'],
    [0.85, { py: -0.3, lean: 34, twist: -6, rhx: 0.7, rhy: -0.5, rhz: 0, wp: -44, wy: 0, ws: 26, lhx: 0.7, lhy: -0.35, lfx: 0.54, rfx: -0.3, mouth: 0.8, hp: 14 }, 'in'],
    [1.1, { py: -0.32, lean: 36, wp: -50, ws: 30 }, 'out'], [1.6, READY, 'io']]), { contacts: [{ t: 0.85, id: 'hit' }, { t: 0.85, id: 'footL' }], trail: [0.6, 1.0], face: 'angry', tags: ['attack', 'heavy'] }),
  mk('dodge', 'Dodge — phantom sidestep', 0.8, false, (t) => K0(t, [[0, READY], [0.18, { ...READY, py: -0.3, lean: 12, pz: 0.1 }, 'io'], [0.4, { py: -0.06, pz: 0.45, lean: -6, lfy: 0.15, rfy: 0.12, twist: -20, hy: -12, eyes: 0.2 }, 'snap'], [0.62, { py: -0.24, pz: 0.45, lfy: 0, rfy: 0 }, 'in'], [0.8, { ...READY, pz: 0.45 }, 'out']]), { contacts: [{ t: 0.62, id: 'footL' }], tags: ['evade'] }),
  mk('defend', 'Defense — haft guard', 0.9, false, (t) => K0(t, [[0, READY], [0.14, { py: -0.2, lean: 8, twist: 0, hipYaw: 0, rhx: 0.5, rhy: -0.08, rhz: 0, wp: 28, wy: 76, grip: 1, lfx: 0.3, rfx: -0.28 }, 'snap'], [0.3, { lean: 3, px: -0.06, hr: 6 }, 'hit'], [0.9, { py: -0.18, lean: 7, wp: 24 }, 'io']]), { contacts: [{ t: 0.3, id: 'block' }] }),
  mk('hit', 'Hit reaction — the head rolls', 0.8, false, (t) => K0(t, [[0, READY], [0.1, { px: -0.14, py: -0.1, lean: -12, side: -5, hr: -30, hy: 20, lhx: 0.5, lhy: -0.25, eyes: -0.6, mouth: 0.8 }, 'snap'], [0.35, { px: -0.1, lean: 6, hr: 14, hy: -8, mouth: 0.4 }, 'out'], [0.8, READY, 'io']]), { face: 'injured', tags: ['reaction'] }),
  mk('injured', 'Injured — dragging, flame guttering', 2.6, true, (t) => { const b = Math.sin(t * w2 / 2.6); return { ...REST, ...STAND, py: -0.1, lean: 14 + 2 * b, side: 5, hipRoll: -3, rhy: -0.78, rhx: 0.1, wp: 80, lhy: -0.4, hr: 10 + 5 * b, hp: 10, lfx: 0.2, rfx: -0.1, mouth: 0.4 }; }, { face: 'injured', tags: ['state'] }),
  mk('gaze', 'Signature — cursed gaze (head raised)', 2.6, false, (t) => K0(t, [
    [0, STAND],
    [0.5, { ...STAND, lhx: 0.5, lhy: 0.1, lhz: 0.2, lean: -4, py: -0.06, hr: -8, hy: 0 }, 'io'],
    [0.95, { lhx: 0.85, lhy: 0.52, lhz: 0.05, lean: -8, py: -0.05, hp: -4, hy: 0, hr: 0, brow: -0.6, mouth: 0.9, twist: -6, rhy: -0.7, wp: 74 }, 'snap'],
    [2.0, { lhx: 0.88, lhy: 0.55, hp: -2, mouth: 1 }, 'io'],
    [2.6, STAND, 'io']]), { face: 'hollow-grin', tags: ['signature'] }),
  mk('victory', 'Victory — the head laughs', 2.4, false, (t) => K0(t, [[0, STAND], [0.6, { ...STAND, lhx: 0.6, lhy: 0.55, lhz: 0.3, rhx: 0.4, rhy: 0.5, wp: 84, lean: -8, hp: -10, hr: 14, mouth: 1 }, 'back'], [1.6, { hr: -14, hy: 8 }, 'sine'], [2.4, STAND, 'io']]), { face: 'hollow-grin', tags: ['finish'] }),
  // ---- mounted
  mk('mount_idle', 'Mounted idle — mare stamps, fire breathes', 3.0, true, (t) => ({ ...REST, ...SEAT, lean: 3 + Math.sin(t * w2 / 3), hr: 4 * Math.sin(t * w2 / 3) }),
    { mounted: true, horse: (t) => Q({ gait: 0, ph: 0, amp: 0, paw: t > 1.2 && t < 1.8 ? (t - 1.2) / 0.6 : 0, neck: 0.2 * Math.sin(t * w2 / 3), head: -4 * Math.sin(t * w2 / 3), ears: Math.sin(t * 5) * 0.5, tail: 0.3, py: 0.8 * Math.sin(t * w2 / 3), eye: 1 }) }),
  mk('mount_walk', 'Mounted walk', 1.4, true, (t) => ({ ...REST, ...SEAT, lean: 3 + 1.5 * Math.sin(t * w2 / 0.7), hr: 5 * Math.sin(t * w2 / 1.4), vel: 70 }),
    { mounted: true, rootSpeed: 70, horse: (t) => Q({ gait: 1, amp: 1, ph: t / 1.4, neck: 0.2, head: 3 * Math.sin(t * w2 / 1.4), vel: 70 }), contacts: [{ t: 0, id: 'hoofLH' }, { t: 0.35, id: 'hoofLF' }, { t: 0.7, id: 'hoofRH' }, { t: 1.05, id: 'hoofRF' }] }),
  mk('mount_gallop', 'Mounted gallop — pursuit', 0.56, true, (t) => ({ ...REST, ...SEAT, py: -0.4, lean: 22 + 2 * Math.sin(t * w2 / 0.56), rhx: 0.5, rhy: -0.4, wp: 14, wy: -3, ws: 10, hr: 8 * Math.sin(t * w2 / 0.56), lhx: 0.5, lhy: -0.35, vel: 420 }),
    { mounted: true, rootSpeed: 420, horse: (t) => Q({ gait: 4, amp: 1, ph: t / 0.56, neck: 0.5, head: -8, vel: 420, tail: 1, ears: -0.6, jaw: 0.3 }), contacts: [{ t: 0, id: 'hoofRH' }, { t: 0.07, id: 'hoofLH' }, { t: 0.28, id: 'hoofRF' }, { t: 0.35, id: 'hoofLF' }] }),
  mk('mount_charge', 'Signature — spectral charge', 2.2, false, (t) => K0(t, [
    [0, { ...SEAT }],
    [0.5, { ...SEAT, lean: -10, py: -0.38, rhx: 0.45, rhy: 0.2, wp: 70, wy: 0, grip: 1, lhx: 0.5, lhy: 0.2, hp: -4, mouth: 0.7 }, 'io'],
    [0.9, { ...SEAT, py: -0.4, lean: 26, rhx: 0.8, rhy: -0.28, rhz: 0.05, wp: 2, wy: -2, ws: 20, grip: 1, lhx: 0.8, lhy: -0.28, lhz: 0.05, vel: 520, mouth: 0.8 }, 'in'],
    [2.2, { lean: 28, vel: 520 }, 'lin']]),
    { mounted: true, trail: [0.8, 2.2], face: 'angry', horse: (t) => { const rr = t < 0.5 ? Math.sin((t / 0.5) * Math.PI * 0.5) * 0.75 : Math.max(0, 0.75 - (t - 0.5) * 3.2); const g = t > 0.7; return Q({ gait: g ? 4 : 0, amp: g ? Math.min(1, (t - 0.7) * 2.5) : 0, ph: Math.max(0, t - 0.7) / 0.5, rear: rr, neck: 0.6, head: -10, tail: 1.2, ears: -0.8, jaw: 0.5, vel: 520 }); }, contacts: [{ t: 0.5, id: 'apex' }, { t: 0.7, id: 'hoofLF' }], tags: ['signature'] }),
  mk('mount_slash', 'Mounted secondary attack — passing cut', 1.4, false, (t) => K0(t, [
    [0, { ...SEAT, vel: 250 }],
    [0.4, { ...SEAT, lean: 8, twist: 62, rhx: 0.2, rhy: -0.1, rhz: 0.6, wp: 8, wy: 105, grip: 0, ws: -10, hp: 8, vel: 250 }, 'io'],
    [0.62, { ...SEAT, lean: 16, twist: -36, rhx: 0.7, rhy: -0.25, rhz: 0.5, wp: 6, wy: -70, ws: 14, mouth: 0.6, vel: 250 }, 'in'],
    [1.4, { ...SEAT, vel: 250 }, 'io']]),
    { mounted: true, trail: [0.42, 0.85], face: 'angry', horse: (t) => Q({ gait: 2, amp: 1, ph: t / 0.62, neck: 0.3, head: -4, vel: 250, tail: 0.6 }), contacts: [{ t: 0.62, id: 'hit' }], tags: ['attack'] }),
  mk('mount_rear', 'Mounted evade — rearing sidestep', 1.6, false, (t) => K0(t, [[0, SEAT], [0.35, { ...SEAT, lean: 14, py: -0.4 }, 'io'], [0.75, { ...SEAT, lean: 26, py: -0.44, rhx: 0.5, rhy: 0.3, wp: 70, lhx: 0.7, lhy: 0.4, mouth: 0.8, hp: 10 }, 'snap'], [1.6, SEAT, 'io']]),
    { mounted: true, horse: (t) => { const r = t < 0.35 ? 0 : t < 0.75 ? Math.sin(((t - 0.35) / 0.4) * Math.PI * 0.5) : Math.max(0, 1 - (t - 0.75) * 2); return Q({ rear: r * 0.95, neck: 0.5 * r, head: -8 * r, paw: r > 0.8 ? ((t * 2) % 1) : 0, px: -0.08 * 0, ears: -0.8 * r, jaw: r * 0.7, tail: r, py: -2 * (1 - r) * (t < 0.35 ? Math.sin(t / 0.35 * 3.14) : 0) }); }, contacts: [{ t: 0.75, id: 'apex' }, { t: 1.4, id: 'hoofLF' }], tags: ['evade'] }),
  mk('summon', 'Signature — ghost cavalry summons', 3.2, false, (t) => K0(t, [
    [0, SEAT],
    [0.6, { ...SEAT, lean: -6, py: -0.42, rhx: 0.4, rhy: 0.65, rhz: 0.2, wp: 80, grip: 0, lhx: 0.6, lhy: 0.6, lhz: 0.3, hp: -8, mouth: 1 }, 'io'],
    [2.4, { rhy: 0.7, lhy: 0.65, hr: 6, mouth: 1 }, 'sine'],
    [3.2, SEAT, 'io']]),
    { mounted: true, face: 'hollow-grin', horse: (t) => { const r = t < 0.5 ? 0 : t < 1.0 ? (t - 0.5) / 0.5 : t < 2.4 ? 1 : Math.max(0, 1 - (t - 2.4) * 1.5); return Q({ rear: 0.8 * r, neck: 0.5 * r, head: -9 * r, paw: r > 0.8 ? (t * 2) % 1 : 0, ears: -0.8 * r, jaw: r, tail: r }); }, tags: ['signature'] }),
];
