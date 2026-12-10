// Generic, deterministic clip framework. Poses are flat numeric records so every rig family (humanoid, tentacle, ...)
// shares keyframing, blending, looping, speed and contact-frame metadata. Time is in frames (30 fps default).
import { EaseFn, clamp, ease, lerp } from '../../../core/math';

export type PoseRec = Record<string, number>;
export type PoseKey<P> = [number, Partial<P>, (EaseFn | keyof typeof ease)?];

export interface ClipDef<P extends PoseRec> {
  id: string;
  label: string;
  category: 'idle' | 'locomotion' | 'attack' | 'defense' | 'reaction' | 'ability' | 'emote';
  frames: number;
  loop: boolean;
  /** named contact frames (impact, footfall, release...) in clip-local frames */
  contacts: Record<string, number>;
  pose: (t: number) => P;
}
export type ClipLib<P extends PoseRec> = Record<string, ClipDef<P>>;

export function blendPose<P extends PoseRec>(a: P, b: P, w: number): P {
  if (w <= 0) return a;
  if (w >= 1) return b;
  const o: PoseRec = { ...a };
  for (const k in b) o[k] = lerp(a[k] ?? b[k], b[k], w);
  return o as P;
}

/** Keyframed pose animation; each key inherits missing fields from the previous key. */
export function keyPose<P extends PoseRec>(t: number, keys: PoseKey<P>[], base: P): P {
  const full: P[] = [];
  let prev = base;
  for (const k of keys) { prev = { ...prev, ...k[1] }; full.push(prev); }
  if (t <= keys[0][0]) return full[0];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const e = keys[i][2];
      const fn: EaseFn = typeof e === 'function' ? e : e ? ease[e] : ease.inOutCubic;
      return blendPose(full[i - 1], full[i], fn(clamp((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))));
    }
  }
  return full[full.length - 1];
}

export interface ClipMetaOut { id: string; label: string; category: string; frames: number; loop: boolean; contacts: Record<string, number> }
export const clipMeta = <P extends PoseRec>(lib: ClipLib<P>): ClipMetaOut[] =>
  Object.values(lib).map(({ id, label, category, frames, loop, contacts }) => ({ id, label, category, frames, loop, contacts }));

/** Local clip time for a global frame. Looping clips wrap; one-shots hold their last pose. */
export function clipTime<P extends PoseRec>(def: ClipDef<P>, frame: number, start: number, speed: number): number {
  const t = Math.max(0, (frame - start) * speed);
  return def.loop ? t % def.frames : Math.min(t, def.frames);
}

/** Evaluate a clip with a short cross-fade from `from` (default idle) so clip changes never pop. */
export function evalClip<P extends PoseRec>(lib: ClipLib<P>, id: string, frame: number, start = 0, speed = 1, from = 'idle', blend = 7): P {
  const def = lib[id] ?? lib.idle;
  const t = clipTime(def, frame, start, speed);
  const cur = def.pose(t);
  const raw = Math.max(0, (frame - start) * speed);
  if (def !== lib[from] && lib[from] && raw < blend) {
    const base = lib[from];
    return blendPose(base.pose(clipTime(base, frame, 0, 1)), cur, ease.inOutCubic(raw / blend));
  }
  return cur;
}

/** Quantise a value into ratchet steps (mechanical / stop-motion feel). */
export const ratchet = (v: number, step: number) => Math.round(v / step) * step;

export const loopPhase = (t: number, frames: number) => (t % frames) / frames;
