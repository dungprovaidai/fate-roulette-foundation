import React from 'react';
import { Composition } from 'remotion';
import { RigLab } from '../labs/RigLab';
import { EpisodeTemplate } from '../../engine/episode/EpisodeTemplate';
import { buildShowcase } from '../showcase/showcase';
import { FPS, H, W } from '../../engine/theme';
import { WheelLab } from '../labs/WheelLab';

const showcase = buildShowcase();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Showcase"
      component={EpisodeTemplate as unknown as React.FC<Record<string, unknown>>}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={showcase.total}
      defaultProps={{ production: showcase.production, snapshot: showcase.snapshot, characters: showcase.characters, audio: true, tags: true }}
    />
    <Composition id="RigLab" component={RigLab} width={W} height={H} fps={FPS} durationInFrames={120} defaultProps={{ t0: 0 }} />
    <Composition id="WheelLabFixture" component={WheelLab as unknown as React.FC<Record<string, unknown>>} width={W} height={H} fps={FPS} durationInFrames={480} defaultProps={{ role: 'hunter' as const, fixture: true }} />
    <Composition id="WheelLive" component={WheelLab as unknown as React.FC<Record<string, unknown>>} width={W} height={H} fps={FPS} durationInFrames={480} defaultProps={{ role: 'hunter' as const, fixture: false }} />
  </>
);
