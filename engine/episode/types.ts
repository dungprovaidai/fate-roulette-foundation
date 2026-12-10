// Data-driven episode production schema (v1). A production file is plain JSON: no code, no hardcoded characters.
// Wheels and reveals are driven by a frozen WheelSnapshot (contracts/wheel.md); scenes are declarative.
import type { ClipSeg } from '../motion/track';
import type { CamKey, CamShake } from '../camera/Camera';
import type { EnvKind } from '../environments/scenes';
import type { SubtitleCue } from '../subtitles/Subtitles';
import type { AudioCue } from '../audio/AudioCues';
import type { Role } from '../registry/types';

export type Keys = [number, number][];
export interface ActorSpec {
  id: string;
  kind: 'humanoid' | 'serpent' | 'wraith';
  design?: 'viewer' | 'warden';
  prop?: 'none' | 'flashlight' | 'staff';
  rim?: string;
  x?: number | Keys;
  y?: number;
  scale?: number;
  facing?: 1 | -1;
  track?: ClipSeg[];
  /** creatures: follow another actor at a (keyed) world distance behind it */
  follow?: string;
  gap?: Keys;
  yOff?: number;
  reach?: Keys;
  open?: Keys;
  alpha?: Keys;
  width?: number;
  segs?: number;
  hitStop?: { f: number; hold: number }[];
  glowUnder?: string;
}
export interface VfxSpec {
  type: 'rain' | 'fog' | 'particles' | 'godrays' | 'pointLight' | 'lightCone' | 'lightning' | 'runeCircle' | 'shockwave' | 'impact' | 'flash' | 'trail' | 'orb';
  from?: number;
  to?: number;
  props?: Record<string, unknown>;
  attach?: { actor: string; point: 'prop' | 'head' | 'feet' | 'chest'; len?: number };
  layer?: 'back' | 'front';
}
export interface SceneSpec {
  env: { kind: EnvKind; seed?: number; groundY?: number };
  scroll?: { mode: 'track' | 'keys' | 'none'; actor?: string; keys?: Keys; mult?: number; start?: number };
  camera?: { keys?: CamKey[]; shakes?: CamShake[]; handheld?: number };
  actors: ActorSpec[];
  vfx?: VfxSpec[];
  grade?: { shadow: string; highlight: string; opacity: number };
  glitch?: [number, number][];
  vignette?: number;
  fade?: { inFrames?: number; outFrames?: number; color?: string };
  tag?: string;
}

export type ShotSpec =
  | { id: string; type: 'opening'; dur: number }
  | { id: string; type: 'wheel'; dur: number; role: Role; spin: { start: number; dur: number; turns?: number; salt?: number }; heading?: string; kicker?: string }
  | { id: string; type: 'reveal'; dur: number; role: Role; characterId?: string; kicker?: string }
  | { id: string; type: 'scene'; dur: number; scene: SceneSpec }
  | { id: string; type: 'cliffhanger'; dur: number; scene: SceneSpec; text?: string; teaser?: string }
  | { id: string; type: 'ending'; dur: number; lines?: string[]; footer?: string };

export interface EpisodeProduction {
  schemaVersion: 1;
  episodeId: string;
  part: number;
  title: string;
  /** informational: showcase/test productions are never official episodes */
  kind: 'showcase' | 'episode';
  fps: number;
  width: number;
  height: number;
  shots: ShotSpec[];
  subtitles: SubtitleCue[];
  audio: { music?: { src: string; volume: number; fadeOutFrames?: number }; cues: AudioCue[] };
  /** optional tags drawn in the corner for system labels (showcase only) */
  systemTags?: { shot: string; label: string }[];
}
export const totalFrames = (p: EpisodeProduction) => p.shots.reduce((s, x) => s + x.dur, 0);
export const shotStarts = (p: EpisodeProduction) => {
  let a = 0;
  return p.shots.map((s) => {
    const r = { id: s.id, from: a, dur: s.dur };
    a += s.dur;
    return r;
  });
};
