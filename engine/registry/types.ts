// Types mirror the repository data contracts: data/characters/*.json, data/episodes/*.json,
// data/config.json, templates/wheel-snapshot.json and templates/wheel-entry.json.
export type Role = 'hunter' | 'protector';

export interface CharacterVisual {
  version: number;
  portrait: string | null;
  designSheet: string | null;
  rig: string | null;
  voice: string | null;
  description: string;
  rights: string;
}
export interface CharacterRecord {
  id: string;
  name: string;
  nameVi: string;
  aliases: string[];
  roles: string[];
  status: 'concept' | 'approved' | 'retired' | string;
  weight: number;
  origin: string;
  loreStatus: string;
  powers: string[];
  limits: string[];
  visual: CharacterVisual;
  proposedVisual?: Partial<CharacterVisual> & { approved: false; status: string };
  notes: string;
}
export interface Appearance {
  characterId: string;
  visuallyRevealed: boolean;
  visualVersion: number | null;
}
export interface EpisodePart {
  number: number;
  status: 'draft' | 'in-production' | 'rendered' | 'published' | string;
  publishedAt: string | null;
  url: string | null;
  appearances: Appearance[];
}
export interface EpisodeRecord {
  id: string;
  title: string;
  status: string;
  selectionMode: 'scripted' | 'seeded' | string;
  seed: number | string | null;
  parts: EpisodePart[];
  [k: string]: unknown;
}
export interface SeriesConfig {
  schemaVersion: number;
  seriesTitle: string;
  language: string;
  width: number;
  height: number;
  fps: number;
  defaultPartSeconds: number;
  wheelRoles: Role[];
  wheelImplementation: string;
  defaultWeight: number;
}

export interface WheelEntry {
  characterId: string;
  weight: number;
  visibility: 'silhouette' | 'portrait';
  portraitPath: string | null;
  visualVersion: number | null;
}
export interface WheelSnapshotWheel {
  role: Role;
  entries: WheelEntry[];
  selectedIds: string[];
}
export interface WheelSnapshot {
  schemaVersion: number;
  episodeId: string;
  sourceCommit: string | null;
  selectionMode: 'scripted' | 'seeded' | string;
  seed: number | string | null;
  wheels: WheelSnapshotWheel[];
}
export interface Registry {
  config: SeriesConfig;
  characters: CharacterRecord[];
  episodes: EpisodeRecord[];
  snapshots: WheelSnapshot[];
}
export interface DataIssue {
  level: 'error' | 'warning';
  code: string;
  message: string;
}
