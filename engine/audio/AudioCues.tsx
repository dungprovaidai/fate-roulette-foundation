import React from 'react';
import { Audio, Sequence } from 'remotion';
import { resolveAsset } from '../assets';

export interface AudioCue {
  id: string;
  /** absolute frame in the composition */
  frame: number;
  /** repo-relative path, e.g. assets/audio/showcase/hit.wav */
  src: string;
  volume?: number;
  durationInFrames?: number;
  playbackRate?: number;
  /** semantic stem for mixing/reporting */
  stem?: 'sfx' | 'ambience' | 'music' | 'voice';
}
export interface DuckWindow { from: number; to: number; amount?: number }

/** Duck factor (0..1] for a frame given speech windows (smooth 8-frame attack/release). */
export const duckAt = (f: number, windows: DuckWindow[] = []) => {
  let d = 1;
  for (const w of windows) {
    const a = Math.min(1, Math.max(0, (f - (w.from - 8)) / 8));
    const r = Math.min(1, Math.max(0, (w.to + 8 - f) / 8));
    d = Math.min(d, 1 - (w.amount ?? 0.55) * Math.min(a, r));
  }
  return d;
};

export const AudioCues: React.FC<{ cues: AudioCue[]; masterVolume?: number }> = ({ cues, masterVolume = 1 }) => (
  <>
    {cues.map((c) => (
      <Sequence key={c.id + c.frame} from={Math.max(0, c.frame)} durationInFrames={c.durationInFrames ?? 300} layout="none">
        <Audio src={resolveAsset(c.src)} volume={(c.volume ?? 1) * masterVolume} playbackRate={c.playbackRate ?? 1} />
      </Sequence>
    ))}
  </>
);

export const MusicBed: React.FC<{ src: string; volume?: number; duck?: DuckWindow[]; fadeOutFrom?: number; fadeOutFrames?: number; loop?: boolean }> = ({ src, volume = 0.6, duck = [], fadeOutFrom, fadeOutFrames = 30, loop }) => (
  <Audio
    src={resolveAsset(src)}
    loop={loop}
    volume={(f) => volume * duckAt(f, duck) * (fadeOutFrom ? Math.min(1, Math.max(0, 1 - (f - fadeOutFrom) / fadeOutFrames)) : 1)}
  />
);
