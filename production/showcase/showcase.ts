// Builds the showcase inputs from the LIVE registry: the wheel snapshot is created (scripted draw) from data/,
// then SFX cues are derived from the real animation (wheel pegs, footfalls, strike contacts).
import raw from './showcase.production.json';
import { registry, characterIndex } from '../../engine/registry/registry';
import { createSnapshot } from '../../engine/registry/roulette';
import type { EpisodeProduction } from '../../engine/episode/types';
import { shotStarts, totalFrames } from '../../engine/episode/types';
import type { AudioCue } from '../../engine/audio/AudioCues';
import { planSpin, tickFrames } from '../../engine/wheels/kinematics';
import { WALK, RUN, SPRINT } from '../../engine/motion/locomotion';
import type { Registry } from '../../engine/registry/types';

const A = 'assets/audio/showcase/';
export const SHOWCASE_SELECTION = { hunter: ['dullahan'], protector: ['thay-phap'] };

export function buildShowcase(reg: Registry = registry) {
  const production = structuredClone(raw) as unknown as EpisodeProduction;
  const { snapshot, issues } = createSnapshot(reg, { episodeId: 'showcase-v1', mode: 'scripted', selection: SHOWCASE_SELECTION });
  const starts = Object.fromEntries(shotStarts(production).map((s) => [s.id, s.from]));
  const cues: AudioCue[] = [];
  let n = 0;
  const add = (src: string, frame: number, volume = 1, extra: Partial<AudioCue> = {}) => cues.push({ id: `c${n++}-${src}`, frame: Math.round(frame), src: A + src + '.wav', volume, ...extra });

  add('title-hit', 12, 0.95);
  // wheels: every peg crossing the pointer ticks; landing gets a boom
  for (const shot of production.shots) {
    if (shot.type !== 'wheel') continue;
    const wheel = snapshot.wheels.find((w) => w.role === shot.role)!;
    const plan = planSpin(wheel.entries, wheel.selectedIds[0], shot.spin.start, shot.spin.dur, shot.spin.turns ?? 5, shot.spin.salt ?? 1, 18);
    const base = starts[shot.id];
    add('spin-whoosh', base + shot.spin.start - 6, 0.55);
    tickFrames(wheel.entries, plan).forEach((f, i) => add('tick', base + f, 0.55 + (i % 2) * 0.1));
    const land = base + shot.spin.start + shot.spin.dur;
    if (shot.role === 'hunter') {
      add('boom', land - 2, 0.9);
      add('heartbeat', land + 10, 0.6);
    } else {
      add('glass-shimmer', land - 2, 0.7);
      add('boom', land, 0.6);
    }
  }
  add('reveal-sting', starts['reveal'] + 46, 0.85);
  add('thunder', starts['reveal'] + 54, 0.6);

  // alley: footfalls from the same cycle params the rig uses (walk 0-100, run 150-300, frantic 300-450)
  const a = starts['alley'];
  add('rain-loop', a, 0.35, { durationInFrames: 240 });
  add('rain-loop', a + 225, 0.35, { durationInFrames: 240 });
  for (let t = 9; t < 100; t += WALK.period / 2) add('footstep', a + t, 0.22);
  for (let t = 150; t < 230; t += RUN.period / 2) add('footstep', a + t, 0.34);
  for (let t = 230; t < 300; t += RUN.period / 2) add('footstep', a + t, 0.38);
  for (let t = 300; t < 450; t += SPRINT.period / 2) add('footstep', a + t, 0.42);
  add('growl', a + 92, 0.6);
  add('thunder', a + 226, 0.75);
  add('whoosh', a + 250, 0.5);
  add('growl', a + 330, 0.5, { playbackRate: 0.9 });

  // forest
  const f = starts['forest'];
  add('wind-drone', f, 0.4, { durationInFrames: 300 });
  for (let t = 0; t < 118; t += SPRINT.period / 2) add('footstep', f + t, 0.4);
  for (let t = 238; t < 270; t += SPRINT.period / 2) add('footstep', f + t, 0.4);
  add('growl', f + 70, 0.65, { playbackRate: 1.1 });
  add('hit', f + 138, 0.8);
  add('whoosh', f + 160, 0.5);
  add('growl', f + 190, 0.55);

  // temple combat: SFX locked to the contact frames authored in engine/motion/combat.ts
  const t = starts['temple'];
  add('wind-drone', t, 0.3, { durationInFrames: 300 });
  add('rune-charge', t + 24, 0.8);
  add('magic-burst', t + 82, 0.8);
  add('thunder', t + 82, 0.7);
  add('whoosh', t + 196, 0.6);
  add('hit', t + 209, 0.95);
  add('growl', t + 224, 0.45, { playbackRate: 0.8 });
  add('whoosh', t + 274, 0.6);
  add('hit', t + 284, 1);
  add('magic-burst', t + 302, 1);
  add('boom', t + 302, 0.8);

  // cliffhanger + ending
  const c = starts['cliffhanger'];
  add('sting-cliff', c + 4, 0.8);
  add('growl', c + 14, 0.5, { playbackRate: 0.85 });
  for (let i = 0; i < 4; i++) add('heartbeat', c + 24 + i * 30, 0.5 + i * 0.12);
  add('glass-shimmer', starts['ending'] + 6, 0.55);

  production.audio.cues = cues;
  return { production, snapshot, issues, characters: characterIndex(reg.characters), total: totalFrames(production) };
}
