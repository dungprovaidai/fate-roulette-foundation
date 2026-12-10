import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registry, fixtureRegistry } from '../registry/registry';
import { buildPool, createSnapshot, deriveRevealMap, validateSnapshot, drawSeeded } from '../registry/roulette';

test('live registry: nobody revealed, all silhouettes, protagonist excluded', () => {
  assert.equal(deriveRevealMap(registry.episodes).size, 0);
  const snap = createSnapshot(registry, { episodeId: 't', mode: 'scripted', selection: { hunter: ['dullahan'], protector: ['thor'] } });
  assert.deepEqual(snap.issues, []);
  for (const w of snap.snapshot.wheels) {
    assert.ok(w.entries.length > 0);
    assert.ok(w.entries.every((e) => e.visibility === 'silhouette' && e.portraitPath === null));
    assert.ok(!w.entries.some((e) => e.characterId === 'viewer'));
  }
});

test('fixture: published+revealed+approved => canonical portrait; drafts never unlock', () => {
  const fx = fixtureRegistry();
  const hunters = buildPool('hunter', fx.characters, fx.episodes, fx.config);
  const by = Object.fromEntries(hunters.map((e) => [e.characterId, e]));
  assert.equal(by['dullahan'].visibility, 'portrait');
  assert.match(by['dullahan'].portraitPath!, /portrait-test-b\.svg$/);
  assert.equal(by['jormungandr'].visibility, 'silhouette'); // only in a draft part
  const snap = createSnapshot(fx, { episodeId: 'fx', mode: 'scripted', selection: { hunter: ['dullahan'], protector: ['thor'] } });
  const missing = validateSnapshot(snap.snapshot, fx.characters, fx.config, (p) => fs.existsSync(p));
  assert.deepEqual(missing, []);
});

test('revealed without approved portrait => error + silhouette (no invented art)', () => {
  const fx = fixtureRegistry();
  fx.characters = fx.characters.map((c) => (c.id === 'dullahan' ? { ...c, status: 'concept', visual: { ...c.visual, portrait: null, version: 0 } } : c));
  const { snapshot, issues } = createSnapshot(fx, { episodeId: 'x', mode: 'scripted', selection: { hunter: [], protector: [] } });
  assert.ok(issues.some((i) => i.code === 'REVEALED_WITHOUT_PORTRAIT'));
  assert.equal(snapshot.wheels[0].entries.find((e) => e.characterId === 'dullahan')!.visibility, 'silhouette');
});

test('validation catches bad snapshots; seeded draws are reproducible', () => {
  const { snapshot } = createSnapshot(registry, { episodeId: 'v', mode: 'scripted', selection: { hunter: ['dullahan'], protector: ['thor'] } });
  const bad = structuredClone(snapshot);
  bad.wheels[0].entries.push({ ...bad.wheels[0].entries[0] });
  bad.wheels[0].entries.push({ characterId: 'viewer', weight: 0, visibility: 'silhouette', portraitPath: null, visualVersion: null });
  bad.wheels[1].selectedIds = ['dullahan'];
  const codes = validateSnapshot(bad, registry.characters, registry.config).map((i) => i.code);
  for (const c of ['DUPLICATE_ID', 'PROTAGONIST_IN_POOL', 'ROLE_MISMATCH', 'BAD_WEIGHT', 'SELECTION_NOT_IN_POOL']) assert.ok(codes.includes(c), c);
  const pool = snapshot.wheels[0].entries;
  assert.deepEqual(drawSeeded(pool, 42, 2), drawSeeded(pool, 42, 2));
});
