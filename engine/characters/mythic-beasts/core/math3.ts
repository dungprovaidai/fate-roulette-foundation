// 3D rig math for the Character Asset Studio (batch 03+). Pure, deterministic, dependency-free.
// Character space: +X = forward (facing), +Y = up, +Z = character's LEFT. Angles in degrees.
// Euler order (outer->inner): yaw (about Y, + turns toward +Z), pitch (+ leans forward / chin down), roll (+ tilts toward +Z).
export type V3 = [number, number, number];
const D = Math.PI / 180;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const madd = (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const vlen = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {
  const l = vlen(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export interface Frame { o: V3; x: V3; y: V3; z: V3 }
export const IDF: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
export const dirW = (f: Frame, l: V3): V3 => [
  f.x[0] * l[0] + f.y[0] * l[1] + f.z[0] * l[2],
  f.x[1] * l[0] + f.y[1] * l[1] + f.z[1] * l[2],
  f.x[2] * l[0] + f.y[2] * l[1] + f.z[2] * l[2],
];
export const toW = (f: Frame, l: V3): V3 => add(f.o, dirW(f, l));

export function eul(v: V3, pitch: number, roll: number, yaw: number): V3 {
  let [x, y, z] = v;
  const cr = Math.cos(roll * D), sr = Math.sin(roll * D);
  [y, z] = [y * cr - z * sr, y * sr + z * cr];
  const cp = Math.cos(pitch * D), sp = Math.sin(pitch * D);
  [x, y] = [x * cp + y * sp, -x * sp + y * cp];
  const cy = Math.cos(yaw * D), sy = Math.sin(yaw * D);
  [x, z] = [x * cy - z * sy, x * sy + z * cy];
  return [x, y, z];
}
/** Child frame: translate by `off` in the parent's local space, then rotate by the given Euler angles. */
export function child(f: Frame, off: V3, pitch = 0, roll = 0, yaw = 0): Frame {
  return {
    o: toW(f, off),
    x: dirW(f, eul([1, 0, 0], pitch, roll, yaw)),
    y: dirW(f, eul([0, 1, 0], pitch, roll, yaw)),
    z: dirW(f, eul([0, 0, 1], pitch, roll, yaw)),
  };
}
export const rootFrame = (o: V3, pitch = 0, roll = 0, yaw = 0): Frame => child({ ...IDF, o }, [0, 0, 0], pitch, roll, yaw);

/** Two-bone IK in 3D with a pole vector. */
export function ik2(a: V3, t: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } {
  const d = sub(t, a);
  const raw = vlen(d) || 0.001;
  const dist = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, raw));
  const dn = mul(d, 1 / raw);
  const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let pp = sub(pole, mul(dn, dot(pole, dn)));
  if (vlen(pp) < 1e-4) pp = [0, 0, 1];
  const pn = norm(pp);
  return { mid: add(add(a, mul(dn, x)), mul(pn, h)), end: add(a, mul(dn, dist)) };
}

/** Catmull-Rom sample through a V3 polyline: returns n points per segment. */
export function spline3(pts: V3[], per = 4): V3[] {
  const out: V3[] = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      const p: V3 = [0, 0, 0];
      for (let j = 0; j < 3; j++) p[j] = 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3);
      out.push(p);
    }
  }
  out.push(pts[n - 1]);
  return out;
}
export const rad = (d: number) => d * D;
