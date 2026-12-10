import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { clamp, ease } from '../core/math';
import { fonts } from '../theme';

export interface SubtitleCue {
  id: string;
  start: number;
  end: number; // exclusive
  text: string;
  speaker?: string;
  emotion?: 'neutral' | 'tense' | 'whisper' | 'shout';
  /** 'draft' = estimated timing (no measured audio yet); 'measured' = aligned to real waveform */
  timing?: 'draft' | 'measured';
  /** path of the real spoken audio, or null when no voice exists */
  audio?: string | null;
}

/** Phone-safe subtitles: sits above the platform UI zone, highlights words progressively, never covers the face band. */
export const Subtitles: React.FC<{ cues: SubtitleCue[]; bottom?: number; accent?: string }> = ({ cues, bottom = 520, accent = '#ffd479' }) => {
  const frame = useCurrentFrame();
  const cue = cues.find((c) => frame >= c.start && frame < c.end);
  if (!cue) return null;
  const words = cue.text.split(/\s+/);
  const local = frame - cue.start;
  const dur = cue.end - cue.start;
  const inP = ease.outCubic(clamp(local / 7));
  const outP = clamp((cue.end - frame) / 7);
  const speakP = clamp((local - 4) / Math.max(1, dur - 14));
  const active = Math.floor(speakP * words.length);
  const size = cue.emotion === 'shout' ? 62 : cue.emotion === 'whisper' ? 46 : 54;
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute', left: 70, right: 70, bottom, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
          opacity: inP * outP, transform: `translateY(${(1 - inP) * 24}px)`,
        }}
      >
        {cue.speaker && (
          <div style={{ fontFamily: fonts.body, fontWeight: 700, fontSize: 24, letterSpacing: '0.3em', textTransform: 'uppercase', color: accent, textShadow: '0 2px 8px #000' }}>{cue.speaker}</div>
        )}
        <div style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.0), rgba(0,0,0,0.5))', padding: '14px 30px 18px', borderRadius: 26, textAlign: 'center', fontFamily: fonts.body, fontWeight: 700, fontSize: size, lineHeight: 1.25, color: '#fff', textShadow: '0 3px 0 #000c, 0 0 18px #000c', fontStyle: cue.emotion === 'whisper' ? 'italic' : 'normal' }}>
          {words.map((w, i) => (
            <span key={i} style={{ color: i === active ? accent : i < active ? '#fff' : '#ffffffcc', display: 'inline-block', transform: i === active ? 'scale(1.06)' : 'none', marginRight: '0.28em' }}>
              {w}
            </span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
