// Pose = flat dictionary of numeric channels. Blendable, keyframeable, deterministic.
//
// Shared channel vocabulary (every character may add its own extras, default 0):
//  root   : px py pz (pelvis offset from rest) · pyaw ppitch proll (whole-body turn/lean/roll about pelvis)
//  spine  : bend lean twist · neck/head: nk hp hr hy (head pitch+down, roll+left, yaw+left)
//  arms   : {l|r}hx {l|r}hy {l|r}hz hand target in chest space (x fwd, y up from chest origin, z outward) · {l|r}sh shrug · {l|r}el elbow flare · aW chest->world blend
//  legs   : {l|r}fx {l|r}fy {l|r}fz ball-of-foot target in character space (y = height) · {l|r}fp heel lift (deg) · {l|r}fw foot yaw
//  weapon : wp wr wy (weapon orientation rel. chest) · wl (length scale) · lg (off-hand grip distance along weapon, 0 = free)
//  tail   : tp (base pitch) tc (curl/segment) ty (yaw) tw (wave amplitude) ts (wave speed)
//  face   : eye brow mouth smile gx gy snarl pup lid
import { EaseFn, ease, lerp, clamp } from '../../../core/math';

export type Pose = Record<string, number>;
export type Key = [number, Pose, (keyof typeof ease | EaseFn)?];

export function blend(a: Pose, b: Pose, w: number): Pose {
  const o: Pose = { ...a };
  for (const k in b) o[k] = lerp(a[k] ?? 0, b[k], w);
  return o;
}
/** Keyframed pose. Each key inherits missing channels from the previous key (starting at `base`). */
export function keys(f: number, ks: Key[], base: Pose): Pose {
  const full: Pose[] = [];
  let prev = base;
  for (const k of ks) { prev = { ...prev, ...k[1] }; full.push(prev); }
  if (f <= ks[0][0]) return full[0];
  for (let i = 1; i < ks.length; i++) {
    if (f <= ks[i][0]) {
      const e = ks[i][2];
      const fn: EaseFn = typeof e === 'function' ? e : e ? ease[e] : ease.inOutCubic;
      return blend(full[i - 1], full[i], fn(clamp((f - ks[i - 1][0]) / Math.max(1e-6, ks[i][0] - ks[i - 1][0]))));
    }
  }
  return full[full.length - 1];
}
/** Foot trajectory for a gait phase p in [0,1): returns forward offset and lift. */
export function gaitFoot(p: number, stride: number, lift: number, stance = 0.6): { x: number; y: number } {
  p = ((p % 1) + 1) % 1;
  if (p < stance) return { x: stride * (1 - (2 * p) / stance), y: 0 };
  const s = (p - stance) / (1 - stance);
  const e = ease.inOutCubic(s);
  return { x: lerp(-stride, stride, e), y: Math.sin(Math.PI * s) * lift };
}
export const S = (f: number, period: number, ph = 0) => Math.sin(((f / period) + ph) * Math.PI * 2);

export interface Contact { frame: number; type: 'foot' | 'hit' | 'weapon' | 'impact' | 'release' | 'fx'; socket: string; note?: string }
export interface ClipDef {
  id: string;
  label: string;
  group: 'ambient' | 'locomotion' | 'combat' | 'reaction' | 'ability' | 'emote';
  frames: number; // at 30 fps
  loop: boolean;
  pose: (f: number) => Pose; // f in [0, frames]
  contacts?: Contact[];
  /** character-space units advanced per frame while this clip plays (for treadmill-matching in compositions) */
  groundSpeed?: number;
  weapon?: 'required' | 'optional' | 'none';
}
