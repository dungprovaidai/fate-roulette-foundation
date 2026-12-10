// Clip registry + data-driven timeline tracks (blend between clips, expose contact frames).
import { EaseFn, ease } from '../core/math';
import { Pose, PoseFn, blendPose } from '../rig/skeleton';
import * as L from './locomotion';
import * as C from './combat';

export const CLIPS: Record<string, PoseFn> = {
  idle: L.idle, idleScared: L.idleScared, idleAlert: L.idleAlert,
  walk: L.walk, sneak: L.sneak, jog: L.jog, run: L.run, runFrantic: L.runFrantic, runLookBack: L.runLookBack,
  crouchHide: L.crouchHide, startle: L.startle, stumble: L.stumble, getUp: L.getUp, gasp: L.gasp,
  guard: C.guard, strike: C.strike.pose, thrust: C.thrust.pose, block: C.block.pose, dodge: C.dodge.pose,
  hitReact: C.hitReact.pose, cast: C.cast.pose, victory: C.victory, kneel: C.kneel,
};
export const CONTACTS: Record<string, number> = { strike: C.strike.contact!, thrust: C.thrust.contact!, block: C.block.contact!, hitReact: C.hitReact.contact!, cast: C.cast.contact! };

export interface ClipSeg {
  clip: keyof typeof CLIPS | string;
  from: number;
  /** frames of cross-fade from the previous segment */
  blend?: number;
  /** playback speed multiplier */
  speed?: number;
}

function evalSeg(track: ClipSeg[], i: number, t: number): Pose {
  const s = track[i];
  const fn = CLIPS[s.clip] ?? CLIPS.idle;
  const local = Math.max(0, (t - s.from) * (s.speed ?? 1));
  const cur = fn(local);
  if (i > 0 && s.blend && t - s.from < s.blend) {
    const w = (ease.inOutCubic as EaseFn)((t - s.from) / s.blend);
    return blendPose(evalSeg(track, i - 1, t), cur, w);
  }
  return cur;
}
export function evalTrack(track: ClipSeg[], t: number): Pose {
  let idx = 0;
  for (let i = 0; i < track.length; i++) if (track[i].from <= t) idx = i;
  return evalSeg(track, idx, t);
}
export const trackPoseFn = (track: ClipSeg[]): PoseFn => (t) => evalTrack(track, t);
/** absolute frames at which segments make contact (for VFX / SFX / hit-stop sync) */
export const contactFrames = (track: ClipSeg[]) =>
  track.filter((s) => CONTACTS[s.clip as string] !== undefined).map((s) => s.from + CONTACTS[s.clip as string] / (s.speed ?? 1));
