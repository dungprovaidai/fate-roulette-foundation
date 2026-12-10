// 3D helpers for the 2.5D rig family. Character space: +x = screen-right at the front view, y DOWN, +z = toward the viewer
// (the direction the character faces at yaw 0). View yaw rotates the character about the vertical axis:
// yaw 0 = front, 90 = character faces screen-right (side), 180 = back. Orthographic, fully deterministic.
import { DEG, clamp } from '../../../core/math';

export interface V3 { x: number; y: number; z: number }
export interface P2 { x: number; y: number; z: number } // projected: z = depth toward viewer

export const V = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
export const add3 = (a: V3, b: V3): V3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub3 = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mul3 = (a: V3, s: number): V3 => ({ x: a.x * s, y: a.y * s, z: a.z * s });
export const dot3 = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross3 = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const len3 = (a: V3) => Math.hypot(a.x, a.y, a.z);
export const norm3 = (a: V3): V3 => { const l = len3(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
export const lerp3 = (a: V3, b: V3, t: number): V3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
export const dist3 = (a: V3, b: V3) => len3(sub3(a, b));

export const rotY = (p: V3, deg: number): V3 => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
};
export const rotX = (p: V3, deg: number): V3 => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
};
export const rotZ = (p: V3, deg: number): V3 => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z };
};

/** Unit direction from (pitch, abduction): pitch 0 = down, 90 = forward, 180 = up; abduction swings sideways (side = +1 left / -1 right). */
export function dirFrom(pitch: number, abd: number, side: number): V3 {
  const p = pitch * DEG, a = abd * DEG;
  return { x: side * Math.sin(a), y: Math.cos(a) * Math.cos(p), z: Math.cos(a) * Math.sin(p) };
}

/** Two-bone IK in 3D with a pole vector. Returns the mid joint and the (reach-clamped) end effector. */
export function ik2(root: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } {
  const to = sub3(target, root);
  const dRaw = len3(to) || 0.0001;
  const d = clamp(dRaw, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const u = mul3(to, 1 / dRaw);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let pp = sub3(pole, mul3(u, dot3(pole, u)));
  if (len3(pp) < 1e-4) pp = V(0, 0, 1);
  pp = norm3(pp);
  const mid = add3(add3(root, mul3(u, a)), mul3(pp, h));
  return { mid, end: add3(root, mul3(u, d)) };
}

export type Projector = (p: V3) => P2;
export const makeProj = (yawDeg: number): Projector => {
  const c = Math.cos(yawDeg * DEG), s = Math.sin(yawDeg * DEG);
  return (p) => ({ x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c });
};
/** project a direction vector (no translation) */
export const projV = makeProj;

export function fabrik(pts: V3[], lens: number[], target: V3, iters = 5): V3[] {
  const p = pts.map((q) => ({ ...q }));
  const root = { ...p[0] };
  for (let it = 0; it < iters; it++) {
    p[p.length - 1] = { ...target };
    for (let i = p.length - 2; i >= 0; i--) {
      const d = norm3(sub3(p[i], p[i + 1]));
      p[i] = add3(p[i + 1], mul3(d, lens[i]));
    }
    p[0] = { ...root };
    for (let i = 1; i < p.length; i++) {
      const d = norm3(sub3(p[i], p[i - 1]));
      p[i] = add3(p[i - 1], mul3(d, lens[i - 1]));
    }
  }
  return p;
}
