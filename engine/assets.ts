import { staticFile } from 'remotion';

/** Resolve a repository-relative asset path (e.g. `assets/characters/x/portrait.png`) to a servable URL. */
export const resolveAsset = (repoPath: string): string => (repoPath.startsWith('public/') ? staticFile(repoPath.slice(7)) : staticFile(repoPath));
