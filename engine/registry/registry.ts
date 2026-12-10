import raw from './registry.generated.json';
import type { CharacterRecord, Registry } from './types';
import { createSnapshot } from './roulette';

/** The live registry as committed in data/. Regenerate with `node scripts/sync-registry.mjs`. */
export const registry = raw as unknown as Registry;

export const characterIndex = (chars: CharacterRecord[] = registry.characters) =>
  Object.fromEntries(chars.map((c) => [c.id, c])) as Record<string, CharacterRecord>;

/**
 * TEST FIXTURE ONLY. Simulates "Thor and Dullahan have appeared in a published part with an approved
 * portrait" so portrait rendering can be verified. It never touches data/ and is never used by the showcase.
 */
export function fixtureRegistry(): Registry {
  const chars = registry.characters.map((c) => {
    const fx: Record<string, string> = { thor: 'a', dullahan: 'b', 'cu-chulainn': 'c', 'ma-da': 'd' };
    if (!fx[c.id]) return c;
    return {
      ...c,
      status: 'approved',
      visual: { ...c.visual, version: 1, portrait: `public/fixtures/portrait-test-${fx[c.id]}.svg`, rights: 'TEST-FIXTURE' },
    };
  });
  return {
    ...registry,
    characters: chars,
    episodes: [
      {
        id: 'fixture-ep',
        title: 'FIXTURE (not a real episode)',
        status: 'published',
        selectionMode: 'scripted',
        seed: null,
        parts: [
          {
            number: 1,
            status: 'published',
            publishedAt: '2000-01-01',
            url: null,
            appearances: [
              { characterId: 'thor', visuallyRevealed: true, visualVersion: 1 },
              { characterId: 'dullahan', visuallyRevealed: true, visualVersion: 1 },
              { characterId: 'cu-chulainn', visuallyRevealed: true, visualVersion: 1 },
              { characterId: 'ma-da', visuallyRevealed: true, visualVersion: 1 },
            ],
          },
          { number: 2, status: 'draft', publishedAt: null, url: null, appearances: [{ characterId: 'jormungandr', visuallyRevealed: true, visualVersion: 1 }] },
        ],
      },
    ],
  };
}

export const liveSnapshot = (episodeId: string, sel: { hunter: string[]; protector: string[] }) =>
  createSnapshot(registry, { episodeId, mode: 'scripted', selection: sel }).snapshot;
