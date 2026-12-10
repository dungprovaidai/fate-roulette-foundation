// Deterministic math, easing, 3D-lite vectors, projection and keyframe helpers.
// Every function is pure: no Math.random, no Date.now. Rig space: x = forward, y = up, z = character's left. Units = cm.
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number) => (a === b ? 0 : (v - a) / (b - a));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp(invLerp(a, b, v));
  return t * t * (3 - 2 * t);
};
export const wrap = (v: number, m: number) => ((v % m) + m) % m;
export const n1 = (v: number) => Math.round(v * 20) / 20;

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
  inQuart: ((t) => t * t * t * t) as EaseFn,
  outBack: ((t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2)) as EaseFn,
  inBack: ((t) => 2.70158 * t * t * t - 1.70158 * t * t) as EaseFn,
  outElastic: ((t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin(((t * 10 - 0.75) * TAU) / 3) + 1)) as EaseFn,
  snap: ((t) => 1 - Math.pow(1 - t, 6)) as EaseFn,
  hold: ((t) => (t >= 1 ? 1 : 0)) as EaseFn,
};
export type EaseName = keyof typeof ease;
export const prog = (frame: number, start: number, dur: number, e: EaseFn = ease.linear) => e(clamp((frame - start) / Math.max(1, dur)));

export function hash(n: number): number {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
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
export function noise1(x: number, seed = 0): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return (hash(i * 7919 + seed * 104729) * (1 - u) + hash((i + 1) * 7919 + seed * 104729) * u) * 2 - 1;
}

// ---------- vectors ----------
export interface V3 { x: number; y: number; z: number }
export interface V2 { x: number; y: number }
export const v3 = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
export const add = (a: V3, b: V3): V3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mul = (a: V3, k: number): V3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
export const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const len = (a: V3) => Math.hypot(a.x, a.y, a.z);
export const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};
export const lerp3 = (a: V3, b: V3, t: number): V3 => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) });
export const madd = (a: V3, b: V3, k: number): V3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });

/** yaw: forward vector turns toward +z (left). */
export const rotY = (v: V3, deg: number): V3 => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return { x: v.x * c - v.z * s, y: v.y, z: v.x * s + v.z * c };
};
/** pitch: + tips the top toward +x (forward lean). */
export const rotZ = (v: V3, deg: number): V3 => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return { x: v.x * c + v.y * s, y: -v.x * s + v.y * c, z: v.z };
};
/** roll: + tips the top toward +z (left). */
export const rotX = (v: V3, deg: number): V3 => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c };
};
export const euler = (v: V3, yaw: number, pitch: number, roll: number) => rotY(rotZ(rotX(v, roll), pitch), yaw);

/** Two-bone IK in 3D. `pole` biases elbow/knee direction. */
export function ik3(s: V3, t: V3, l1: number, l2: number, pole: V3) {
  const dv = sub(t, s);
  const dist = clamp(len(dv), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const u = norm(dv);
  const end = madd(s, u, dist);
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let p = sub(pole, mul(u, dot(pole, u)));
  if (len(p) < 1e-4) p = { x: 0, y: 0, z: 1 };
  p = norm(p);
  const mid = add(madd(s, u, a), mul(p, h));
  return { mid, end };
}

// ---------- view / projection ----------
export interface View { a: number; sa: number; ca: number; sp: number; cp: number; deg: number }
/** deg: 0 front, 45 three-quarter front, 90 side (faces screen-right), 135 three-quarter back, 180 back; negative mirrors. */
export const makeView = (deg: number, pitchDeg = 7): View => {
  const a = deg * DEG;
  return { a, sa: Math.sin(a), ca: Math.cos(a), sp: Math.sin(pitchDeg * DEG), cp: Math.cos(pitchDeg * DEG), deg };
};
/** returns screen point (y down, rig units) and depth (+ toward camera). */
export const proj = (p: V3, w: View) => {
  const dep = p.x * w.ca - p.z * w.sa;
  return { x: p.x * w.sa + p.z * w.ca, y: -p.y * w.cp + dep * w.sp, d: dep };
};
/** view-space vector: x right, y up, z toward camera */
export const projVec = (p: V3, w: View): V3 => ({ x: p.x * w.sa + p.z * w.ca, y: p.y, z: p.x * w.ca - p.z * w.sa });

// ---------- keyframes ----------
export type Pose = Record<string, number>;
export type Key = [number, Pose, EaseName?];
const fullCache = new WeakMap<Key[], Pose[]>();
/** Keyframed pose: each key inherits missing channels from the previous key (starting from `base`). */
export function keyed(t: number, keys: Key[], base: Pose): Pose {
  let full = fullCache.get(keys);
  if (!full) {
    full = [];
    let prev = base;
    for (const k of keys) {
      prev = { ...prev, ...k[1] };
      full.push(prev);
    }
    fullCache.set(keys, full);
  }
  if (t <= keys[0][0]) return full[0];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const fn = ease[keys[i][2] ?? 'inOutCubic'];
      const w = fn(clamp((t - keys[i - 1][0]) / Math.max(1e-6, keys[i][0] - keys[i - 1][0])));
      const a = full[i - 1], b = full[i];
      const o: Pose = {};
      for (const k in b) o[k] = lerp(a[k] ?? b[k], b[k], w);
      return o;
    }
  }
  return full[full.length - 1];
}
export const addPose = (p: Pose, d: Pose): Pose => {
  const o = { ...p };
  for (const k in d) o[k] = (o[k] ?? 0) + d[k];
  return o;
};
export const blendPoses = (a: Pose, b: Pose, w: number): Pose => {
  const o: Pose = { ...a };
  for (const k in b) o[k] = lerp(a[k] ?? b[k], b[k], w);
  return o;
};
/** Catmull-Rom sample through control points. */
export function spline3(pts: V3[], samplesPerSeg: number): V3[] {
  const out: V3[] = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y), z: f(p0.z, p1.z, p2.z, p3.z) });
    }
  }
  out.push(pts[n - 1]);
  return out;
}
