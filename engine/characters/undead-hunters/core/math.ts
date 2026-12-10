// Deterministic math helpers. No wall-clock, no unseeded randomness.
export type V3 = [number, number, number];
export type Pt = { x: number; y: number };

export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const frac = (v: number) => v - Math.floor(v);
export const mod = (v: number, m: number) => ((v % m) + m) % m;
export const remap = (v: number, a: number, b: number) => clamp((v - a) / (b - a), 0, 1);
/** pulse that rises over [a,b] and falls over [c,d] */
export const window4 = (v: number, a: number, b: number, c: number, d: number) => sstep(remap(v, a, b)) * (1 - sstep(remap(v, c, d)));

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const vlerp = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** v' = Ry(yaw) * Rx(pitch) * Rz(roll) * v.  x = character left, y = up, z = forward. */
export function rot(v: V3, yaw: number, pitch = 0, roll = 0): V3 {
  const cr = Math.cos(roll), sr = Math.sin(roll);
  let x = v[0] * cr + v[1] * sr, y = -v[0] * sr + v[1] * cr, z = v[2];
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const y2 = y * cp - z * sp, z2 = y * sp + z * cp; y = y2; z = z2;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x2 = x * cy + z * sy, z3 = -x * sy + z * cy;
  return [x2, y, z3];
}

// ---- easing -------------------------------------------------------------
export type EaseId = 'lin' | 'io' | 'in' | 'out' | 'snap' | 'back' | 'hold' | 'pop';
export const EASE: Record<EaseId, (t: number) => number> = {
  lin: (t) => t,
  io: (t) => t * t * (3 - 2 * t),
  in: (t) => Math.pow(t, 2.3),
  out: (t) => 1 - Math.pow(1 - t, 2.3),
  snap: (t) => Math.pow(t, 4.5),
  back: (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  hold: (t) => (t < 1 ? 0 : 1),
  pop: (t) => Math.sin(t * Math.PI * 0.5) * (1 + 0.12 * Math.sin(t * Math.PI)),
};

// ---- deterministic hash / rng -------------------------------------------
export function hash(n: number): number {
  let h = (Math.floor(n) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}
/** hash of (seed, index) in [0,1) */
export const h2 = (seed: number, i: number) => hash(seed * 7919 + i * 104729 + 17);
export function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- colour ---------------------------------------------------------------
export function hex2rgb(c: string): [number, number, number] {
  let s = c.replace('#', '');
  if (s.length === 3) s = s.split('').map((x) => x + x).join('');
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgb2hex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export function mix(a: string, b: string, t: number): string {
  const A = hex2rgb(a), B = hex2rgb(b);
  return rgb2hex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
export const f2 = (n: number) => (Math.abs(n) < 1e-3 ? '0' : (Math.round(n * 100) / 100).toString());
