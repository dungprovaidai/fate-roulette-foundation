// Character Asset Studio — 3D helpers. Characters are authored in a character-local space:
//   +x = forward, +y = up, +z = the character's RIGHT side. Units are "studio px" (1 unit = 1 px at scale 1).
// A View rotates the character about the vertical axis and projects orthographically (2.5D turnarounds).
export const DEG = Math.PI / 180;
export interface V3 { x: number; y: number; z: number }
export interface P2 { x: number; y: number }
export const V = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
export const add = (a: V3, b: V3): V3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mul = (a: V3, s: number): V3 => ({ x: a.x * s, y: a.y * s, z: a.z * s });
export const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const len = (a: V3) => Math.hypot(a.x, a.y, a.z);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
export const mix3 = (a: V3, b: V3, t: number): V3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
export const clampN = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;

/** Euler rotation: yaw (about y, + turns forward toward the right/+z), pitch (about z, + tips the top forward), roll (about x, + tips the top to the right). */
export interface Ang { yaw?: number; pitch?: number; roll?: number }
export function rot(p: V3, a: Ang): V3 {
  let { x, y, z } = p;
  if (a.roll) { const r = a.roll * DEG, c = Math.cos(r), s = Math.sin(r); const z2 = z * c + y * s; y = -z * s + y * c; z = z2; }
  if (a.pitch) { const r = a.pitch * DEG, c = Math.cos(r), s = Math.sin(r); const x2 = x * c + y * s; y = -x * s + y * c; x = x2; }
  if (a.yaw) { const r = a.yaw * DEG, c = Math.cos(r), s = Math.sin(r); const x2 = x * c - z * s; z = x * s + z * c; x = x2; }
  return { x, y, z };
}
/** Apply a chain of rotations; the first entry is the innermost (child-most) frame. */
export const rotChain = (p: V3, chain: Ang[]): V3 => chain.reduce((q, a) => rot(q, a), p);

export interface Frame { o: V3; x: V3; y: V3; z: V3 }
export function frameOf(o: V3, chain: Ang[]): Frame {
  return { o, x: rotChain(V(1, 0, 0), chain), y: rotChain(V(0, 1, 0), chain), z: rotChain(V(0, 0, 1), chain) };
}
export const fp = (f: Frame, x: number, y: number, z: number): V3 => ({
  x: f.o.x + f.x.x * x + f.y.x * y + f.z.x * z,
  y: f.o.y + f.x.y * x + f.y.y * y + f.z.y * z,
  z: f.o.z + f.x.z * x + f.y.z * y + f.z.z * z,
});
export const fd = (f: Frame, x: number, y: number, z: number): V3 => sub(fp(f, x, y, z), f.o);

/** Two-bone IK. Returns the mid joint (elbow/knee) bent toward `pole`, and the (possibly clamped) end. */
export function ik2(root: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } {
  const d = sub(target, root);
  const dl = len(d) || 1e-6;
  const dist = clampN(dl, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.3);
  const dir = mul(d, 1 / dl);
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let perp = sub(pole, mul(dir, dot(pole, dir)));
  if (len(perp) < 1e-4) perp = cross(dir, V(0, 0, 1));
  perp = norm(perp);
  return { mid: add(add(root, mul(dir, a)), mul(perp, h)), end: add(root, mul(dir, dist)) };
}

export interface View { yaw: number; elev: number; cx: number; cy: number; s: number }
/** yaw 0 = side view facing screen-right, 90 = front, 180 = side facing left, 270 = back. */
export function proj(p: V3, v: View): P2 & { d: number } {
  const a = v.yaw * DEG, c = Math.cos(a), s = Math.sin(a), e = v.elev * DEG;
  const X = p.x * c - p.z * s;
  const D = p.x * s + p.z * c;
  return { x: v.cx + v.s * X, y: v.cy + v.s * (-p.y * Math.cos(e) + D * Math.sin(e)), d: D };
}
/** projected direction vector (no translation) and camera-facing depth. */
export function projDir(p: V3, v: View): P2 & { d: number } {
  const a = v.yaw * DEG, c = Math.cos(a), s = Math.sin(a), e = v.elev * DEG;
  const X = p.x * c - p.z * s;
  const D = p.x * s + p.z * c;
  return { x: v.s * X, y: v.s * (-p.y * Math.cos(e) + D * Math.sin(e)), d: D };
}
/** how much a surface with normal n (character space) faces the camera: >0 visible. */
export function facing(n: V3, v: View): number {
  const a = v.yaw * DEG;
  return n.x * Math.sin(a) + n.z * Math.cos(a);
}
