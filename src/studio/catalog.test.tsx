import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { BATCHES, characterRecords, studioCharacters, type PreviewProps } from './catalog';
import { registry } from '../../engine/registry/registry';

const props: PreviewProps = { frame: 20, view: 40, zoom: 1, expression: 'neutral', weapon: 'drawn', damage: 0, lighting: 'cinematic', showRig: false, clip: 'idle', ability: null };

test('six batches share 24 unique packages, 25 records, and existing proposed assets', () => {
  assert.equal(studioCharacters.length, 24);
  assert.equal(new Set(studioCharacters.map((c) => c.id)).size, 24);
  assert.equal(characterRecords.size, 25);
  assert.equal(registry.episodes.length, 0);
  assert.equal(registry.snapshots.length, 0);
  for (const batch of Object.keys(BATCHES)) assert.equal(studioCharacters.filter((c) => c.batch === batch).length, 4);
  for (const c of studioCharacters) {
    const record = characterRecords.get(c.id)!;
    assert.ok(record, c.id);
    assert.equal(record.status, 'concept');
    assert.equal(record.visual.version, 0);
    assert.equal(record.visual.portrait, null);
    assert.equal(record.proposedVisual?.approved, false);
    for (const field of ['portrait', 'designSheet', 'rig'] as const) {
      const path = record.proposedVisual?.[field];
      assert.ok(path && !path.includes('..') && fs.existsSync(path), `${c.id}.${field}: ${path}`);
    }
    assert.ok(c.clips.some((x) => x.id === c.defaultClip), c.id);
    assert.equal(new Set(c.clips.map((x) => x.id)).size, c.clips.length, c.id);
    assert.ok(c.expressions.includes('neutral'));
    assert.ok(c.clips.every((x) => Number.isFinite(x.frames) && x.frames > 0), c.id);
    assert.ok(c.abilities.every((x) => Number.isFinite(x.frames) && x.frames > 0), c.id);
    assert.equal(c.abilities.length, 3, c.id);
  }
});

test('every SVG character and signature ability renders finite, deterministic geometry through the shared API', () => {
  for (const c of studioCharacters.filter((x) => x.batch !== 'cursed-warriors')) {
    const render = (p: PreviewProps) => {
      const html = renderToStaticMarkup(c.render(p));
      assert.ok(html.includes('<svg') && html.length > 1000, c.id);
      assert.doesNotMatch(html, /NaN|Infinity|undefined/, `${c.id}: ${p.clip}/${p.ability}`);
      return html;
    };
    const first = render({ ...props, clip: c.defaultClip });
    assert.equal(first, render({ ...props, clip: c.defaultClip }), c.id);
    for (const ability of c.abilities) render({ ...props, clip: c.defaultClip, ability: ability.id, frame: ability.frames / 2 });
    render({ ...props, clip: c.defaultClip, expression: c.expressions[c.expressions.length - 1], weapon: c.weapons[c.weapons.length - 1], showRig: true, damage: 0.5, view: 180 });
  }
});
