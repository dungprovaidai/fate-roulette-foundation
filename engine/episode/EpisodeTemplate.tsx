// EpisodeTemplate: render any EpisodeProduction JSON + frozen WheelSnapshot. Zero hardcoded characters.
import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import type { CharacterRecord, WheelSnapshot } from '../registry/types';
import type { EpisodeProduction, ShotSpec } from './types';
import { shotStarts } from './types';
import { SceneShot } from './SceneShot';
import { Cliffhanger, CharacterReveal, SeriesEnding, SeriesOpening } from '../sequences/Sequences';
import { WheelStage } from '../wheels/WheelStage';
import { Subtitles } from '../subtitles/Subtitles';
import { AudioCues, MusicBed } from '../audio/AudioCues';
import { useFontsReady, fonts } from '../theme';

export interface EpisodeProps {
  production: EpisodeProduction;
  snapshot: WheelSnapshot;
  characters: Record<string, CharacterRecord>;
  /** include audio elements (disable for silent previews/stills) */
  audio?: boolean;
  /** draw small system labels (showcase builds) */
  tags?: boolean;
}

const ShotView: React.FC<{ shot: ShotSpec; snapshot: WheelSnapshot; characters: Record<string, CharacterRecord> }> = ({ shot, snapshot, characters }) => {
  switch (shot.type) {
    case 'opening':
      return <SeriesOpening />;
    case 'wheel': {
      const wheel = snapshot.wheels.find((w) => w.role === shot.role)!;
      return <WheelStage wheel={wheel} characters={characters} spin={shot.spin} heading={shot.heading} kicker={shot.kicker} />;
    }
    case 'reveal': {
      const wheel = snapshot.wheels.find((w) => w.role === shot.role)!;
      const id = shot.characterId ?? wheel.selectedIds[0];
      const entry = wheel.entries.find((e) => e.characterId === id)!;
      return <CharacterReveal role={shot.role} character={characters[id]} entry={entry} kicker={shot.kicker} />;
    }
    case 'scene':
      return <SceneShot scene={shot.scene} dur={shot.dur} />;
    case 'cliffhanger':
      return (
        <Cliffhanger dur={shot.dur} text={shot.text} teaser={shot.teaser}>
          <SceneShot scene={shot.scene} dur={shot.dur} />
        </Cliffhanger>
      );
    case 'ending':
      return <SeriesEnding dur={shot.dur} lines={shot.lines} footer={shot.footer} />;
  }
};

export const EpisodeTemplate: React.FC<EpisodeProps> = ({ production, snapshot, characters, audio = true, tags = false }) => {
  useFontsReady();
  const starts = shotStarts(production);
  const speech = production.subtitles.filter((s) => s.audio).map((s) => ({ from: s.start, to: s.end }));
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {production.shots.map((shot, i) => (
        <Sequence key={shot.id} from={starts[i].from} durationInFrames={shot.dur} name={`${shot.type}:${shot.id}`}>
          <ShotView shot={shot} snapshot={snapshot} characters={characters} />
        </Sequence>
      ))}
      <Subtitles cues={production.subtitles} />
      {tags &&
        (production.systemTags ?? []).map((t) => {
          const i = production.shots.findIndex((s) => s.id === t.shot);
          if (i < 0) return null;
          return (
            <Sequence key={t.shot} from={starts[i].from + 24} durationInFrames={Math.min(110, production.shots[i].dur - 24)} layout="none">
              <div style={{ position: 'absolute', left: 48, top: 64, padding: '10px 22px', borderRadius: 40, background: '#000a', border: '1.5px solid #ffffff55', fontFamily: fonts.body, fontWeight: 700, fontSize: 22, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#fff' }}>
                {t.label}
              </div>
            </Sequence>
          );
        })}
      {audio && production.audio.music && (
        <MusicBed src={production.audio.music.src} volume={production.audio.music.volume} duck={speech} fadeOutFrom={starts[starts.length - 1].from + production.shots[production.shots.length - 1].dur - (production.audio.music.fadeOutFrames ?? 30)} fadeOutFrames={production.audio.music.fadeOutFrames ?? 30} />
      )}
      {audio && <AudioCues cues={production.audio.cues} />}
    </AbsoluteFill>
  );
};
