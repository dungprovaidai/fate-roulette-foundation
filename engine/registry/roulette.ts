// Renderer-independent wheel data logic implementing contracts/wheel.md + data/README.md.
// Pure functions: the renderer never calls a random function; results come from the frozen snapshot.
import { hashStr, rng } from '../core/math';
import type {
  CharacterRecord,
  DataIssue,
  EpisodeRecord,
  Registry,
  Role,
  SeriesConfig,
  WheelEntry,
  WheelSnapshot,
  WheelSnapshotWheel,
} from './types';

export interface RevealInfo {
  revealed: boolean;
  /** versions declared by published, visually-revealed appearances */
  versions: number[];
}

/** A character is revealed ONLY by a published part whose appearances include it with visuallyRevealed:true. */
export function deriveRevealMap(episodes: EpisodeRecord[]): Map<string, RevealInfo> {
  const map = new Map<string, RevealInfo>();
  for (const ep of episodes) {
    for (const part of ep.parts ?? []) {
      if (part.status !== 'published') continue; // drafts / rendered-but-unpublished never unlock
      for (const a of part.appearances ?? []) {
        if (!a.visuallyRevealed) continue;
        const cur = map.get(a.characterId) ?? { revealed: true, versions: [] };
        if (a.visualVersion != null) cur.versions.push(a.visualVersion);
        map.set(a.characterId, cur);
      }
    }
  }
  return map;
}

export function isEligible(c: CharacterRecord, role: Role): boolean {
  if (c.roles.includes('protagonist')) return false; // the viewer is never a hunter/protector
  if (c.status === 'retired') return false;
  return c.roles.includes(role);
}

/** Build one wheel entry from canonical data. Never invents art: missing portrait => silhouette + issue. */
export function buildEntry(
  c: CharacterRecord,
  reveal: RevealInfo | undefined,
  config: SeriesConfig,
  issues: DataIssue[] = [],
): WheelEntry {
  const base: WheelEntry = {
    characterId: c.id,
    weight: c.weight ?? config.defaultWeight,
    visibility: 'silhouette',
    portraitPath: null,
    visualVersion: null,
  };
  if (!reveal?.revealed) return base;
  const approved = c.status === 'approved' && c.visual.version > 0 && !!c.visual.portrait;
  if (!approved) {
    issues.push({
      level: 'error',
      code: 'REVEALED_WITHOUT_PORTRAIT',
      message: `${c.id} is revealed by a published part but has no owner-approved canonical portrait; keeping silhouette.`,
    });
    return base;
  }
  return { ...base, visibility: 'portrait', portraitPath: c.visual.portrait, visualVersion: c.visual.version };
}

export function buildPool(
  role: Role,
  characters: CharacterRecord[],
  episodes: EpisodeRecord[],
  config: SeriesConfig,
  issues: DataIssue[] = [],
): WheelEntry[] {
  const reveal = deriveRevealMap(episodes);
  const seen = new Set<string>();
  const out: WheelEntry[] = [];
  [...characters]
    .sort((a, b) => a.id.localeCompare(b.id))
    .filter((c) => isEligible(c, role))
    .forEach((c) => {
      if (seen.has(c.id)) {
        issues.push({ level: 'error', code: 'DUPLICATE_ID', message: `duplicate character id ${c.id}` });
        return;
      }
      seen.add(c.id);
      out.push(buildEntry(c, reveal.get(c.id), config, issues));
    });
  return out;
}

/** Weighted draw without replacement, reproducible from (seed). Used only when freezing a snapshot. */
export function drawSeeded(entries: WheelEntry[], seed: number | string, count: number): string[] {
  const r = rng(typeof seed === 'number' ? seed : hashStr(seed));
  const pool = [...entries];
  const picked: string[] = [];
  for (let n = 0; n < Math.min(count, pool.length); n++) {
    const total = pool.reduce((s, e) => s + e.weight, 0);
    let x = r() * total;
    let idx = 0;
    for (; idx < pool.length; idx++) {
      x -= pool[idx].weight;
      if (x <= 0) break;
    }
    picked.push(pool.splice(Math.min(idx, pool.length - 1), 1)[0].characterId);
  }
  return picked;
}

export interface SnapshotRequest {
  episodeId: string;
  mode: 'scripted' | 'seeded';
  seed?: number | string | null;
  /** scripted: explicit ids per role. seeded: counts per role. */
  selection: Partial<Record<Role, string[]>>;
  counts?: Partial<Record<Role, number>>;
  sourceCommit?: string | null;
}

/** Freeze the exact pool, weights, order, portrait path/version and selection. */
export function createSnapshot(reg: Registry, req: SnapshotRequest): { snapshot: WheelSnapshot; issues: DataIssue[] } {
  const issues: DataIssue[] = [];
  const wheels: WheelSnapshotWheel[] = reg.config.wheelRoles.map((role) => {
    const entries = buildPool(role, reg.characters, reg.episodes, reg.config, issues);
    const selectedIds =
      req.mode === 'seeded'
        ? drawSeeded(entries, req.seed ?? 0, req.counts?.[role] ?? 1)
        : [...(req.selection[role] ?? [])];
    return { role, entries, selectedIds };
  });
  const snapshot: WheelSnapshot = {
    schemaVersion: 1,
    episodeId: req.episodeId,
    sourceCommit: req.sourceCommit ?? null,
    selectionMode: req.mode,
    seed: req.mode === 'seeded' ? (req.seed ?? 0) : null,
    wheels,
  };
  issues.push(...validateSnapshot(snapshot, reg.characters, reg.config));
  return { snapshot, issues };
}

export function validateSnapshot(
  snap: WheelSnapshot,
  characters: CharacterRecord[],
  config?: SeriesConfig,
  assetExists?: (repoPath: string) => boolean,
): DataIssue[] {
  const issues: DataIssue[] = [];
  const byId = new Map(characters.map((c) => [c.id, c]));
  const err = (code: string, message: string) => issues.push({ level: 'error', code, message });
  if (config && snap.wheels.length !== config.wheelRoles.length) err('WHEEL_COUNT', 'wheel count differs from config.wheelRoles');
  const roles = new Set<string>();
  for (const w of snap.wheels) {
    if (roles.has(w.role)) err('DUP_ROLE', `duplicate wheel role ${w.role}`);
    roles.add(w.role);
    const ids = new Set<string>();
    for (const e of w.entries) {
      const c = byId.get(e.characterId);
      if (ids.has(e.characterId)) err('DUPLICATE_ID', `${w.role}: duplicate entry ${e.characterId}`);
      ids.add(e.characterId);
      if (!c) {
        err('UNKNOWN_ID', `${w.role}: unknown character ${e.characterId}`);
        continue;
      }
      if (c.roles.includes('protagonist')) err('PROTAGONIST_IN_POOL', `${c.id} is the protagonist`);
      if (!c.roles.includes(w.role)) err('ROLE_MISMATCH', `${c.id} is not eligible for ${w.role}`);
      if (!(e.weight > 0) || !Number.isFinite(e.weight)) err('BAD_WEIGHT', `${c.id} weight must be > 0`);
      if (e.visibility === 'portrait') {
        if (!e.portraitPath || e.visualVersion == null) err('PORTRAIT_FIELDS', `${c.id} portrait entry lacks path/version`);
        else if (assetExists && !assetExists(e.portraitPath)) err('MISSING_ASSET', `${c.id} portrait missing: ${e.portraitPath}`);
      } else if (e.portraitPath) {
        err('SILHOUETTE_WITH_PORTRAIT', `${c.id} silhouette entry must not carry a portrait path`);
      }
    }
    if (w.entries.length === 0) err('EMPTY_POOL', `${w.role} pool is empty`);
    for (const s of w.selectedIds) if (!ids.has(s)) err('SELECTION_NOT_IN_POOL', `${w.role}: selected ${s} not in pool`);
    if (new Set(w.selectedIds).size !== w.selectedIds.length) err('DUP_SELECTION', `${w.role}: duplicate selection`);
  }
  return issues;
}
