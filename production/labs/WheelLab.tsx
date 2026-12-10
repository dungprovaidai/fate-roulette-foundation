import React from 'react';
import { WheelStage } from '../../engine/wheels/WheelStage';
import { characterIndex, fixtureRegistry, registry } from '../../engine/registry/registry';
import { createSnapshot } from '../../engine/registry/roulette';
import type { Role } from '../../engine/registry/types';
import { useFontsReady } from '../../engine/theme';

/** TEST FIXTURE: simulates previously-published characters so canonical portraits can be verified on the wheel. */
export const WheelLab: React.FC<{ role: Role; fixture?: boolean }> = ({ role, fixture = true }) => {
  useFontsReady();
  const fx = fixture ? fixtureRegistry() : registry;
  const { snapshot } = createSnapshot(fx, { episodeId: 'fixture', mode: 'scripted', selection: { hunter: ['dullahan'], protector: [fixture ? 'thor' : 'thay-phap'] } });
  const wheel = snapshot.wheels.find((w) => w.role === role)!;
  return <WheelStage wheel={wheel} characters={characterIndex(fx.characters)} spin={{ start: 30, dur: 240, turns: 4, salt: 2 }} kicker={fixture ? "FIXTURE · không phải tập chính thức" : undefined} />;
};
