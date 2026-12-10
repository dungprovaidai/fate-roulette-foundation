// Deterministic math for the character system. Pure functions only: no Math.random, no Date.now.
export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;
export type V3 = [number, number, number];
export type M3 = [number, number, number, number, number, number, number, number, number];

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a || 1));
  return t * t * (3 - 2 * t);
};
export const wrap = (v: number, m: number) => ((v % m) + m) % m;

export type EaseFn = (t: number) => number;
export const ease = {
  linear: ((t) => t) as EaseFn,
  inQuad: ((t) => t * t) as EaseFn,
  outQuad: ((t) => 1 - (1 - t) * (1 - t)) as EaseFn,
  inOut: ((t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)) as EaseFn,
  inCubic: ((t) => t * t * t) as EaseFn,
  outCubic: ((t) => 1 - Math.pow(1 - t, 3)) as EaseFn,
  inExpo: ((t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10))) as EaseFn,
  outExpo: ((t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))) as EaseFn,
  outBack: ((t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2)) as EaseFn,
  inBack: ((t) => 2.70158 * t * t * t - 1.70158 * t * t) as EaseFn,
  snap: ((t) => 1 - Math.pow(1 - t, 6)) as EaseFn, // explosive attack release
  hold: ((t) => (t >= 1 ? 1 : 0)) as EaseFn,
};
export type EaseName = keyof typeof ease;

/** hash -> [0,1) (deterministic) */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};
/** smooth 1D value noise in [-1,1] */
export const noise = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 17.3) * 2 - 1, hash(i + 1 + seed * 17.3) * 2 - 1, u);
};

// ---- vectors
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const madd = (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];

// ---- 3x3 matrices (row-major; columns are images of basis vectors)
export const MI: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const mRx = (a: number): M3 => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
export const mRy = (a: number): M3 => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
export const mRz = (a: number): M3 => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
export const mMul = (A: M3, B: M3): M3 => {
  const o = new Array(9) as M3;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c];
  return o;
};
export const ap = (m: M3, v: V3): V3 => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
/** euler in degrees: yaw(Y) * pitch(X) * roll(Z) */
export const mEuler = (pitch: number, yaw: number, roll: number): M3 => mMul(mRy(yaw * DEG), mMul(mRx(pitch * DEG), mRz(roll * DEG)));
export const fromCols = (x: V3, y: V3, z: V3): M3 => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
/** frame whose +Y is `dir`, +Z is as close to `hint` as possible */
export const basisY = (dir: V3, hint: V3 = [0, 0, 1]): M3 => {
  const y = norm(dir);
  let z = sub(hint, mul(y, dot(hint, y)));
  if (len(z) < 1e-3) z = sub([1, 0, 0], mul(y, y[0]));
  z = norm(z);
  return fromCols(cross(y, z), y, z);
};
export const rotAxis = (v: V3, axis: V3, ang: number): V3 => {
  const k = norm(axis), c = Math.cos(ang), s = Math.sin(ang);
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
};

/** Two-bone IK. Returns the middle joint (elbow/knee) bending toward `pole`. */
export function ik2(root: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } {
  const to = sub(target, root);
  const dRaw = len(to);
  const d = clamp(dRaw, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.2);
  const u = norm(to);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let p = sub(pole, mul(u, dot(pole, u)));
  if (len(p) < 1e-3) p = sub([0, 0, 1], mul(u, u[2]));
  p = norm(p);
  const mid = add(add(root, mul(u, a)), mul(p, h));
  return { mid, end: add(root, mul(u, d)) };
}
