// Renderer-independent wheel kinematics: segment layout from weights, spin plan from a FROZEN selection,
// pointer flick physics and tick-frame extraction (so SFX lock exactly to the visuals).
import { DEG, clamp, ease, hash, wrapAngle } from '../core/math';
import type { WheelEntry } from '../registry/types';

export interface Seg { i: number; entry: WheelEntry; a0: number; a1: number; mid: number; span: number }
export const layoutSegments = (entries: WheelEntry[]): Seg[] => {
  const total = entries.reduce((s, e) => s + e.weight, 0) || 1;
  let a = 0;
  return entries.map((entry, i) => {
    const span = (entry.weight / total) * 360;
    const s = { i, entry, a0: a, a1: a + span, mid: a + span / 2, span };
    a += span;
    return s;
  });
}

export interface SpinPlan { start: number; dur: number; from: number; to: number; over: number }
/** Resolve the spin from data: the selected id decides where the wheel stops; nothing is random at render time. */
export function planSpin(entries: WheelEntry[], selectedId: string, start: number, dur: number, turns = 5, salt = 1, from = 0): SpinPlan {
  const segs = layoutSegments(entries);
  const s = segs.find((x) => x.entry.characterId === selectedId) ?? segs[0];
  const jitter = (hash(salt * 97 + s.i * 13) - 0.5) * s.span * 0.5; // land off-centre for realism, still inside segment
  const to = 360 * turns - (s.mid + jitter) + from;
  return { start, dur, from, to, over: 2.4 + hash(salt) * 1.2 };
}
export function spinAngle(frame: number, p: SpinPlan): number {
  const t = (frame - p.start) / p.dur;
  if (t <= 0) return p.from;
  if (t < 1) {
    // short wind-up, fast launch, long decaying tail
    const e = 1 - Math.pow(1 - t, 3.6);
    const ramp = ease.inOutQuad(clamp(t / 0.05));
    return p.from + (p.to + p.over - p.from) * e * ramp;
  }
  const s = (frame - p.start - p.dur);
  return p.to + p.over * Math.exp(-s * 0.1) * Math.cos(s * 0.42);
}
// the expression above reaches (to+over) at t=1 (e=1, launch=1)

export function boundaries(entries: WheelEntry[]): number[] {
  return layoutSegments(entries).map((s) => s.a0);
}
/** Frames at which a segment boundary (peg) crosses the pointer. */
export function tickFrames(entries: WheelEntry[], plan: SpinPlan, end = plan.start + plan.dur + 30): number[] {
  const b = boundaries(entries);
  const out: number[] = [];
  let prev = spinAngle(plan.start, plan);
  for (let f = plan.start + 1; f <= end; f++) {
    const a = spinAngle(f, plan);
    for (const x of b) if (Math.floor((x + a) / 360) !== Math.floor((x + prev) / 360)) out.push(f);
    prev = a;
  }
  return out;
}
/** Pointer deflection in degrees. Pegs push it clockwise then it snaps back. */
export function pointerDeflection(angle: number, entries: WheelEntry[], maxDef = 24): number {
  const b = boundaries(entries);
  const span = 360 / Math.max(1, entries.length);
  const W = Math.min(11, span * 0.4);
  let d = 0;
  for (const x of b) {
    const dd = wrapAngle(x + angle);
    if (dd >= -W && dd <= 0) d = Math.max(d, 1 + dd / W);
    else if (dd > 0 && dd < W * 0.4) d = Math.max(d, Math.pow(1 - dd / (W * 0.4), 2));
  }
  return d * maxDef;
}
export const spinSpeed = (frame: number, p: SpinPlan) => spinAngle(frame + 1, p) - spinAngle(frame, p);
export const _d = DEG;
