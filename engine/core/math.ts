// Deterministic math, easing and noise helpers. Everything is a pure function of its inputs so that
// frames render identically on every machine (no Math.random, no Date.now).
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number) => (a === b ? 0 : (v - a) / (b - a));
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp(invLerp(a, b, v));
  return t * t * (3 - 2 * t);
};
export const wrap = (v: number, m: number) => ((v % m) + m) % m;
export const wrapAngle = (deg: number) => wrap(deg + 180, 360) - 180;

export type EaseFn = (t: number) => number;
export const ease = {
  linear: ((t) => t) as EaseFn,
  inQuad: ((t) => t * t) as EaseFn,
  outQuad: ((t) => 1 - (1 - t) * (1 - t)) as EaseFn,
  inOutQuad: ((t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)) as EaseFn,
  inCubic: ((t) => t * t * t) as EaseFn,
  outCubic: ((t) => 1 - Math.pow(1 - t, 3)) as EaseFn,
  inOutCubic: ((t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)) as EaseFn,
  outQuart: ((t) => 1 - Math.pow(1 - t, 4)) as EaseFn,
  outQuint: ((t) => 1 - Math.pow(1 - t, 5)) as EaseFn,
  inExpo: ((t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10))) as EaseFn,
  outExpo: ((t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))) as EaseFn,
  outBack: ((t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }) as EaseFn,
  inBack: ((t) => {
    const c1 = 1.70158;
    return (c1 + 1) * t * t * t - c1 * t * t;
  }) as EaseFn,
  outElastic: ((t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return Math.pow(2, -10 * t) * Math.sin(((t * 10 - 0.75) * TAU) / 3) + 1;
  }) as EaseFn,
};
export type EaseName = keyof typeof ease;

/** progress of `frame` within [start, start+dur], eased and clamped. */
export const prog = (frame: number, start: number, dur: number, e: EaseFn = ease.linear) =>
  e(clamp((frame - start) / Math.max(1, dur)));

/** Fast string/number hash -> [0,1). */
export function hash(n: number): number {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** smooth 1D value noise in [-1,1] */
export function noise1(x: number, seed = 0): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash(i * 374761 + seed * 668265) * 2 - 1;
  const b = hash((i + 1) * 374761 + seed * 668265) * 2 - 1;
  return a + (b - a) * u;
}
export function fbm1(x: number, seed = 0, oct = 3): number {
  let s = 0;
  let amp = 0.5;
  let f = 1;
  for (let o = 0; o < oct; o++) {
    s += noise1(x * f, seed + o * 17) * amp;
    amp *= 0.5;
    f *= 2;
  }
  return s;
}

export interface Vec {
  x: number;
  y: number;
}
export const v = (x: number, y: number): Vec => ({ x, y });
export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
export const mul = (a: Vec, s: number): Vec => ({ x: a.x * s, y: a.y * s });
export const polar = (angleDeg: number, len: number): Vec => ({
  x: Math.cos(angleDeg * DEG) * len,
  y: Math.sin(angleDeg * DEG) * len,
});
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

/** Piecewise key interpolation: keys = [[t, value], ...] sorted by t. */
export function keyframes(t: number, keys: [number, number][], e: EaseFn = ease.inOutCubic): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1] = keys[i];
      return lerp(v0, v1, e(invLerp(t0, t1, t)));
    }
  }
  return keys[keys.length - 1][1];
}
