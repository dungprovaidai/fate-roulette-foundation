import { staticFile } from 'remotion';

const bundledAssets: Record<string, string> = {};
export const registerBundledAssets = (assets: Record<string, string>) => Object.assign(bundledAssets, assets);

/** Resolve a repository-relative asset path (e.g. `assets/characters/x/portrait.png`) to a servable URL. */
export const resolveAsset = (repoPath: string): string => bundledAssets[repoPath] ?? (repoPath.startsWith('public/') ? staticFile(repoPath.slice(7)) : staticFile(repoPath));
