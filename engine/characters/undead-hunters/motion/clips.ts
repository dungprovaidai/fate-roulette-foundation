import { EASE, clamp, frac, lerp, mod, sstep } from '../core/math';
import type { Clip, ContactFrame, Equip, ExpressionId, KeyDef, Pose, PosePartial, ProcFn } from '../core/types';
import { POSE_KEYS, REST } from '../core/types';

export const K = (t: number, p: PosePartial, e?: KeyDef[2]): KeyDef => [t, p, e];

export interface ClipOpts {
  loop?: boolean; base?: PosePartial; proc?: ProcFn; expr?: ExpressionId; equip?: Equip; equipAt?: (t: number) => Equip;
  rootSpeed?: number; contacts?: ContactFrame[]; tags?: string[];
}
export function clip(id: string, label: string, dur: number, keys: KeyDef[], o: ClipOpts = {}): Clip {
  return { id, label, dur, loop: !!o.loop, keys, base: o.base, proc: o.proc, expr: o.expr, equip: o.equip, equipAt: o.equipAt, rootSpeed: o.rootSpeed, contacts: o.contacts, tags: o.tags };
}

function compile(c: Clip) {
  const tracks: Record<string, { t: number; v: number; e: any }[]> = {};
  const keys = [...c.keys].sort((a, b) => a[0] - b[0]);
  for (const [t, p, e] of keys) {
    for (const k of Object.keys(p)) {
      (tracks[k] ||= []).push({ t, v: (p as any)[k], e: e || 'io' });
    }
  }
  c._tracks = tracks;
  return tracks;
}

function sampleTrack(tr: { t: number; v: number; e: any }[], t: number, dur: number, base: number, hold: boolean): number {
  const pts = [...tr];
  if (pts[0].t > 0.0001) pts.unshift({ t: 0, v: base, e: 'io' });
  if (!hold && pts[pts.length - 1].t < dur - 0.0001) pts.push({ t: dur, v: base, e: 'io' });
  if (t <= pts[0].t) return pts[0].v;
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i].t) {
      const a = pts[i - 1], b = pts[i];
      const u = (t - a.t) / Math.max(1e-6, b.t - a.t);
      return lerp(a.v, b.v, EASE[b.e as keyof typeof EASE](clamp(u, 0, 1)));
    }
  }
  return pts[pts.length - 1].v;
}

/** Deterministic, random-access pose evaluation. */
export function evalClip(c: Clip, t: number, rest: Pose): Pose {
  const tracks = c._tracks || compile(c);
  const tt = c.loop ? mod(t, c.dur) : clamp(t, 0, c.dur);
  const base: Pose = { ...rest, ...(c.base as any) };
  const out: Pose = { ...base };
  const hold = !!c.tags?.includes('hold');
  for (const k of Object.keys(tracks)) {
    out[k as keyof Pose] = sampleTrack(tracks[k], tt, c.dur, base[k as keyof Pose], hold);
  }
  if (c.proc) c.proc(tt, c.dur, out, base);
  return out;
}

export function makeRest(over?: PosePartial): Pose {
  const r = { ...REST };
  if (over) for (const k of POSE_KEYS) if (over[k] !== undefined) r[k] = over[k] as number;
  return r;
}

// ---------------------------------------------------------------------------
// Gait
// ---------------------------------------------------------------------------
export interface Gait {
  period: number; stride: number; lift: number; sf: number; crouch: number; sway: number; arm: number; armUp: number;
  lean: number; twist: number; roll: number; air?: number; width?: number; bobHead?: number;
}
function footCurve(u: number, g: Gait) {
  if (u < g.sf) {
    const s = u / g.sf;
    return { z: g.stride / 2 - g.stride * s, lift: 0, fp: lerp(0.28, -0.4, s * s) };
  }
  const s = (u - g.sf) / (1 - g.sf);
  const e = sstep(s);
  return { z: -g.stride / 2 + g.stride * e, lift: Math.sin(Math.PI * Math.pow(s, 0.8)) * g.lift, fp: lerp(-0.45, 0.3, s) };
}
export function gaitProc(g: Gait): ProcFn {
  return (t, dur, p, b) => {
    const ph = t / dur;
    const half = g.stride / 2;
    const zs: Record<string, number> = {};
    for (const side of ['r', 'l'] as const) {
      const u = frac(ph + (side === 'l' ? 0.5 : 0));
      const c = footCurve(u, g);
      zs[side] = c.z;
      (p as any)[side + 'fz'] = c.z;
      (p as any)[side + 'fl'] = c.lift;
      (p as any)[side + 'fp'] = c.fp;
      (p as any)[side + 'fx'] = (b as any)[side + 'fx'] + (g.width || 0) * (side === 'r' ? -1 : -1) * 0 + (g.width || 0);
    }
    const aR = zs.l / half, aL = zs.r / half; // opposite leg
    p.rhz = b.rhz + g.arm * aR; p.lhz = b.lhz + g.arm * aL;
    p.rhy = b.rhy + g.armUp * (0.4 + 0.6 * Math.abs(aR)) * 1;
    p.lhy = b.lhy + g.armUp * (0.4 + 0.6 * Math.abs(aL)) * 1;
    const c = Math.cos(Math.PI * 2 * (ph - g.sf / 2));
    p.rx = b.rx - g.sway * c;
    p.roll = b.roll + g.roll * c;
    p.pelvisYaw = b.pelvisYaw + g.twist * Math.cos(Math.PI * 2 * ph);
    p.chestYaw = b.chestYaw - g.twist * 1.5 * Math.cos(Math.PI * 2 * ph);
    p.headYaw = b.headYaw + g.twist * 0.9 * Math.cos(Math.PI * 2 * ph);
    p.lean = b.lean + g.lean;
    p.crouch = b.crouch + g.crouch;
    if (g.air) {
      const q = frac(ph) % 0.5;
      const f0 = g.sf, f1 = 0.5;
      p.air = q > f0 ? Math.sin(((q - f0) / (f1 - f0)) * Math.PI) * g.air : 0;
    }
    p.headPitch = b.headPitch - g.lean * 0.6;
  };
}
export const gaitSpeed = (g: Gait) => g.stride / (g.sf * g.period);

// ---------------------------------------------------------------------------
// Shared clip set ("states"): each character feeds style data so motion differs.
// ---------------------------------------------------------------------------
export interface Style {
  breath: number; shift: number; look: number;
  walk: Gait; run: Gait;
  ready: PosePartial; alert: PosePartial; injured: PosePartial; victory: PosePartial; hitBack?: number;
  turn?: { spin: number; hop?: boolean };
  limpFoot?: 'l' | 'r';
}

const sinp = (t: number, d: number, k = 1, ph = 0) => Math.sin(((t / d) * k + ph) * Math.PI * 2);

export function standardClips(s: Style): Clip[] {
  const out: Clip[] = [];
  out.push(clip('idle', 'Idle', 4, [], {
    loop: true, tags: ['idle'],
    proc: (t, d, p, b) => {
      p.chestLean = b.chestLean + sinp(t, d) * 0.018 * s.breath;
      p.lean = b.lean + sinp(t, d, 1, -0.1) * 0.01 * s.breath;
      p.rx = b.rx + sinp(t, d) * s.shift; p.roll = b.roll + sinp(t, d) * 0.015;
      p.headYaw = b.headYaw + sinp(t, d, 1, 0.25) * 0.08 * s.look;
      p.headPitch = b.headPitch + sinp(t, d, 2) * 0.02;
      p.rhy = b.rhy + sinp(t, d, 1, -0.1) * 0.012; p.lhy = b.lhy + sinp(t, d, 1, -0.1) * 0.012;
      p.crouch = b.crouch + (0.5 + 0.5 * sinp(t, d, 2)) * 0.5 * s.breath;
    },
  }));
  out.push(clip('breathe', 'Ambient Breathing', 3, [], {
    loop: true, tags: ['ambient'],
    proc: (t, d, p, b) => {
      const w = sinp(t, d);
      p.chestLean = b.chestLean + w * 0.04 * s.breath; p.headPitch = b.headPitch - w * 0.03;
      p.rhy = b.rhy + w * 0.03; p.lhy = b.lhy + w * 0.03; p.rhx = b.rhx + w * 0.015; p.lhx = b.lhx + w * 0.015;
      p.crouch = b.crouch + (w * 0.5 + 0.5) * 1.1;
      p.headYaw = b.headYaw + sinp(t, d, 1, 0.3) * 0.18 * s.look; p.headRoll = sinp(t, d, 1, 0.1) * 0.03 * s.look;
      p.fx4 = 0.5 + 0.5 * w;
    },
  }));
  out.push(clip('walk', 'Walk', s.walk.period, [], { loop: true, proc: gaitProc(s.walk), rootSpeed: gaitSpeed(s.walk), tags: ['locomotion'],
    contacts: [{ t: 0, kind: 'foot', label: 'R heel strike' }, { t: s.walk.period / 2, kind: 'foot', label: 'L heel strike' }] }));
  out.push(clip('run', 'Run / Pursuit', s.run.period, [], { loop: true, proc: gaitProc(s.run), rootSpeed: gaitSpeed(s.run), tags: ['locomotion'],
    contacts: [{ t: 0, kind: 'foot', label: 'R strike' }, { t: s.run.period / 2, kind: 'foot', label: 'L strike' }] }));
  const sp = s.turn?.spin ?? Math.PI * 2;
  out.push(clip('turn', 'Turn (pivot 360°)', 1.4, [
    K(0, { crouch: 0 }),
    K(0.25, { crouch: 3, chestYaw: 0.25, headYaw: 0.35, bodyYaw: sp * 0.04, lfl: 0, rfz: 6 }, 'out'),
    K(0.5, { bodyYaw: sp * 0.35, pelvisYaw: -0.3, chestYaw: -0.2, headYaw: -0.1, rfl: 5, lfz: -6, crouch: 4, rx: 0 }, 'io'),
    K(0.95, { bodyYaw: sp * 0.92, pelvisYaw: 0.2, chestYaw: 0.1, crouch: 3, lfl: 5, lfz: 6, rfz: -6 }, 'io'),
    K(1.4, { bodyYaw: sp, pelvisYaw: 0, chestYaw: 0 }, 'back'),
  ], { tags: ['turn'], equip: undefined }));
  out.push(clip('alert', 'Alert', 3.2, [
    K(0, { headYaw: 0 }),
    K(0.5, { headYaw: -0.7, headPitch: -0.05, chestYaw: -0.2, crouch: 4, chestLean: 0.08 }, 'out'),
    K(1.3, { headYaw: -0.7, chestYaw: -0.2, crouch: 4, chestLean: 0.08 }),
    K(1.9, { headYaw: 0.8, headPitch: 0.04, chestYaw: 0.25, crouch: 5, chestLean: 0.1 }, 'io'),
    K(2.6, { headYaw: 0.8, chestYaw: 0.25, crouch: 5, chestLean: 0.1 }),
    K(3.2, { headYaw: 0 }, 'io'),
  ], { loop: true, base: s.alert, expr: 'angry', tags: ['alert'] }));
  out.push(clip('ready', 'Ready Stance', 2.4, [], {
    loop: true, base: s.ready, tags: ['ready'], expr: 'confident',
    proc: (t, d, p, b) => {
      p.chestLean = b.chestLean + sinp(t, d) * 0.022; p.crouch = b.crouch + sinp(t, d, 2) * 0.9;
      p.rx = b.rx + sinp(t, d) * s.shift * 0.7; p.headYaw = b.headYaw + sinp(t, d, 1, 0.2) * 0.04;
      p.rhy = b.rhy + sinp(t, d, 2) * 0.012; p.lhy = b.lhy + sinp(t, d, 2, 0.2) * 0.012;
    },
  }));
  const hb = s.hitBack ?? 1;
  out.push(clip('hit', 'Hit Reaction', 0.85, [
    K(0, {}),
    K(0.07, { lean: -0.22 * hb, chestLean: -0.2 * hb, headPitch: -0.35 * hb, rz: -7 * hb, crouch: 3, rhx: 0.5, lhx: 0.5, rhy: -0.55, lhy: -0.55, rhz: 0.2, lhz: 0.2, air: 0.8 }, 'snap'),
    K(0.2, { lean: -0.3 * hb, chestLean: -0.15 * hb, headPitch: -0.2, rz: -11 * hb, crouch: 5, chestYaw: 0.25, rhx: 0.55, lhx: 0.4, rhy: -0.6, rfz: -9, lfz: 5 }, 'out'),
    K(0.5, { lean: 0.1, chestLean: 0.15, headPitch: 0.15, rz: -3, crouch: 8, rfz: -7, lfz: 6 }, 'io'),
    K(0.85, {}, 'io'),
  ], { expr: 'injured', tags: ['reaction'], contacts: [{ t: 0.07, kind: 'hit', label: 'impact' }] }));
  out.push(clip('injured', 'Injured (limp)', 2.6, [], {
    loop: true, base: s.injured, expr: 'injured', tags: ['injured'],
    proc: (t, d, p, b) => {
      const w = sinp(t, d, 1);
      p.chestLean = b.chestLean + w * 0.05; p.headPitch = b.headPitch + w * 0.03; p.rx = b.rx + sinp(t, d, 1) * 1.2;
      p.crouch = b.crouch + (0.5 + 0.5 * sinp(t, d, 2)) * 2.5;
      p.headRoll = b.headRoll + sinp(t, d, 1, 0.2) * 0.05;
      p.rhy = b.rhy + w * 0.03;
      const lf = s.limpFoot === 'r' ? 'r' : 'l';
      (p as any)[lf + 'fz'] = ((b as any)[lf + 'fz'] || 0) - 4 + sinp(t, d, 1) * 2;
      (p as any)[lf + 'fl'] = 0.5 + 0.5 * sinp(t, d, 2) * 0;
    },
  }));
  out.push(clip('victory', 'Victory', 3, [
    K(0, {}),
    K(0.5, { crouch: 7, lean: -0.05, rhx: 0.2, lhx: 0.2 }, 'io'),
    K(0.9, { crouch: -2, lean: -0.1, chestLean: -0.12, headPitch: -0.12, chestYaw: -0.1 }, 'back'),
    K(1.8, { crouch: -1, lean: -0.1, chestLean: -0.12, headPitch: -0.1, chestYaw: -0.1 }, 'io'),
    K(3, {}, 'io'),
  ], { base: s.victory, expr: 'confident', tags: ['victory'] }));
  out.push(clip('defeat', 'Defeat (collapse)', 2.6, [
    K(0, {}),
    K(0.3, { crouch: 6, lean: 0.1, headPitch: 0.2, chestLean: 0.1, rhx: 0.4, lhx: 0.4, rhy: -0.8 }, 'in'),
    K(1.0, { crouch: 44, lean: 0.2, chestLean: 0.22, headPitch: 0.35, rfz: 20, lfz: -24, lfl: 7, rhy: -0.85, lhy: -0.85, rhz: 0.3, lhz: 0.2, rx: 3 }, 'out'),
    K(1.9, { crouch: 50, lean: 0.35, chestLean: 0.3, headPitch: 0.5, rfz: 20, lfz: -24, lfl: 7, rhy: -0.9, lhy: -0.9, rhz: 0.45, lhz: 0.3, headRoll: 0.1, rx: 4, rz: 8 }, 'io'),
    K(2.6, { crouch: 50, lean: 0.38, chestLean: 0.32, headPitch: 0.5, rfz: 20, lfz: -24, lfl: 7, rhy: -0.92, lhy: -0.92, rhz: 0.5, lhz: 0.4, rx: 4, rz: 9 }, 'io'),
  ], { expr: 'exhausted', tags: ['hold', 'defeat'] }));
  return out;
}
