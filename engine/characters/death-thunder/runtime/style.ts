// Materials, painterly cel-shading bands and lighting presets (shared by all character packages).
import { DEG, V3, clamp, lerp, norm } from './core';
import type { LightingConfig, LightingPreset } from './types';

export const hexToRgb = (h: string): [number, number, number] => {
  const s = h.replace('#', '');
  const f = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
};
export const rgbToHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number) => {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
};

export interface Material { id: string; base: string; shade: string; light: string; deep: string; outline: string; rim: string }
export const mat = (id: string, base: string, o: Partial<Omit<Material, 'id' | 'base'>> = {}): Material => ({
  id,
  base,
  shade: o.shade ?? mix(base, '#1b1236', 0.42),
  light: o.light ?? mix(base, '#fff0d2', 0.3),
  deep: o.deep ?? mix(base, '#07040f', 0.72),
  outline: o.outline ?? mix(base, '#04020a', 0.86),
  rim: o.rim ?? '#9fd4ff',
});

export const LIGHTING: Record<LightingPreset, LightingConfig> = {
  neutral: { preset: 'neutral', azimuth: -30, elevation: 38, key: '#ffffff', rim: '#c8d8ff', shadow: '#2a2540', contrast: 0.55, rimStrength: 0.25, glow: 0.9 },
  cinematic: { preset: 'cinematic', azimuth: -52, elevation: 24, key: '#ffcf8a', rim: '#5fa8ff', shadow: '#150a33', contrast: 1, rimStrength: 0.9, glow: 1.15 },
};
export const resolveLighting = (l?: LightingConfig | LightingPreset): LightingConfig =>
  typeof l === 'string' ? LIGHTING[l] : l ?? LIGHTING.cinematic;

export const lightVec = (l: LightingConfig): V3 =>
  norm({ x: Math.sin(l.azimuth * DEG) * Math.cos(l.elevation * DEG), y: Math.sin(l.elevation * DEG), z: Math.cos(l.azimuth * DEG) * Math.cos(l.elevation * DEG) });
/** direction toward the light on the screen (y down) */
export const lightDir2 = (l: LightingConfig) => {
  const v = lightVec(l);
  const m = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / m, y: -v.y / m };
};
const RIM_DIR: V3 = norm({ x: 0.7, y: 0.25, z: -0.65 });
export const rimDirFor = (l: LightingConfig): V3 => norm({ x: -Math.sign(Math.sin(l.azimuth * DEG) || -1) * 0.7, y: RIM_DIR.y, z: RIM_DIR.z });

export interface Bands { deep: string; shade: string; mid: string; light: string; rim: string; hi: string }
const cache = new Map<string, Bands>();
export function bands(m: Material, l: LightingConfig): Bands {
  const key = `${m.id}|${m.base}|${l.preset}|${l.key}|${l.shadow}|${l.contrast}|${l.rim}`;
  let b = cache.get(key);
  if (!b) {
    const c = l.contrast;
    b = {
      deep: mix(m.deep, l.shadow, 0.35 * c),
      shade: mix(mix(m.base, m.shade, lerp(0.55, 1, c)), l.shadow, 0.22 * c),
      mid: mix(m.base, l.key, 0.07),
      light: mix(m.light, l.key, 0.14),
      rim: mix(m.base, l.rim, 0.8),
      hi: mix(m.light, l.key, 0.32),
    };
    cache.set(key, b);
  }
  return b;
}
/** choose a cel band for a view-space normal. */
export function band(b: Bands, n: V3, L: V3, l: LightingConfig, rimDir: V3): string {
  const d = n.x * L.x + n.y * L.y + n.z * L.z;
  const rim = n.x * rimDir.x + n.y * rimDir.y + n.z * rimDir.z;
  if (l.rimStrength > 0.3 && n.z < 0.42 && rim > 0.55 && d < 0.35) return b.rim;
  const hiT = l.preset === 'cinematic' ? 0.62 : 0.58;
  if (d > 0.93) return b.hi;
  if (d > hiT) return b.light;
  if (d > (l.preset === 'cinematic' ? 0.16 : -0.05)) return b.mid;
  if (d > (l.preset === 'cinematic' ? -0.5 : -0.7)) return b.shade;
  return b.deep;
}
