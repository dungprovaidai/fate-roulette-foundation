// Aggregates data/** into engine/registry/registry.generated.json so bundlers (Remotion/webpack, Vite)
// consume the canonical records without hardcoding any character names or images.
// Usage: node scripts/sync-registry.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readDir = (d) => {
  const dir = path.join(root, d);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
};
const registry = {
  config: JSON.parse(fs.readFileSync(path.join(root, 'data/config.json'), 'utf8')),
  characters: readDir('data/characters'),
  episodes: readDir('data/episodes'),
  snapshots: readDir('data/wheel-snapshots'),
};
const ids = registry.characters.map((c) => c.id);
const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
if (dup.length) throw new Error('Duplicate character ids: ' + dup.join(','));
fs.writeFileSync(path.join(root, 'engine/registry/registry.generated.json'), JSON.stringify(registry, null, 2) + '\n');
console.log(`registry synced: ${registry.characters.length} characters, ${registry.episodes.length} episodes, ${registry.snapshots.length} snapshots`);
