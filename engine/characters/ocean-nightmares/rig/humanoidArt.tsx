// Shared drawing helpers for humanoid characters: head-sphere regions (hair, hats, helmets) that stay correct at any
// viewing angle, torso outlines, projected 3D chains, cloth sheets, off-hand IK and weapon-axis frames.
import React from 'react';
import { DEG, clamp, lerp } from '../../../core/math';
import { V3, add3, sub3, mul3, norm3, cross3, dot3, len3, ik2, Projector } from './vec3';
import { Ctx, Mat, Pt, ShadeOpts, capsule, poly, ribbon, shaded, smoothPath, to2 } from './paint';
import { Frame3, HDims, HJoints, Section, TorsoRow, sectionEdges, torsoSections } from './humanoid';

export type Head = Frame3 & { R: number };

/** direction on the head sphere: theta 0 = forward, +90 = character-left, 180 = back; lat radians (+ = up) */
export function sphereAt(h: Head, theta: number, lat: number, radius = 1): V3 {
  const th = theta * DEG, cl = Math.cos(lat);
  const r = h.R * radius;
  return add3(add3(add3(h.c, mul3(h.right, Math.sin(th) * cl * r)), mul3(h.up, Math.sin(lat) * r)), mul3(h.fwd, Math.cos(th) * cl * r));
}

const wrap2pi = (a: number) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

/**
 * Silhouette-correct cap over the top of the head, bounded by a hairline curve lat(theta).
 * Works for hair, hats, helmets: only the visible part of the boundary is used and closed over the head's silhouette arc.
 */
export function capPath(h: Head, proj: Projector, latFn: (thetaDeg: number) => number, radius = 1.06, steps = 56): string {
  const C = proj(h.c);
  const pts: (Pt & { vis: number })[] = [];
  for (let i = 0; i < steps; i++) {
    const th = -180 + (360 * i) / steps;
    const p3 = sphereAt(h, th, latFn(th), radius);
    const pp = proj(p3);
    pts.push({ x: pp.x, y: pp.y, vis: pp.z - C.z });
  }
  const idx = pts.map((p, i) => ({ p, i })).filter((o) => o.p.vis > 0);
  if (idx.length === 0 || idx.length === steps) return '';
  let s = 0;
  for (let i = 0; i < steps; i++) if (pts[i].vis > 0 && pts[(i - 1 + steps) % steps].vis <= 0) { s = i; break; }
  const run: Pt[] = [];
  for (let k = 0; k < steps; k++) { const p = pts[(s + k) % steps]; if (p.vis <= 0) break; run.push({ x: p.x, y: p.y }); }
  if (run.length < 2) return '';
  const first = run[0], last = run[run.length - 1];
  const r = h.R * radius;
  const a1 = Math.atan2(last.y - C.y, last.x - C.x), a2 = Math.atan2(first.y - C.y, first.x - C.x);
  const up = proj(add3(h.c, h.up));
  const aUp = Math.atan2(up.y - C.y, up.x - C.x);
  let delta = wrap2pi(a2 - a1);
  if (wrap2pi(aUp - a1) > delta) delta -= Math.PI * 2;
  const arc: Pt[] = [];
  for (let k = 1; k < 14; k++) { const a = a1 + (delta * k) / 14; arc.push({ x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r }); }
  return smoothPath([...run, ...arc], true, 0.55);
}

/** polygon around a head-sphere band (used for crowns, brims, bands) between two latitudes over a theta range */
export function bandSegment(h: Head, proj: Projector, th0: number, th1: number, lat0: number, lat1: number, radius = 1.08): { d: string; z: number } {
  const a = proj(sphereAt(h, th0, lat0, radius)), b = proj(sphereAt(h, th1, lat0, radius)), c = proj(sphereAt(h, th1, lat1, radius)), e = proj(sphereAt(h, th0, lat1, radius));
  return { d: poly([a, b, c, e]), z: (a.z + b.z + c.z + e.z) / 4 };
}

export const rowAt = (rows: TorsoRow[], t: number): TorsoRow => {
  for (let i = 1; i < rows.length; i++) {
    if (t <= rows[i].t) {
      const a = rows[i - 1], b = rows[i], k = (t - a.t) / (b.t - a.t || 1);
      return { t, w: lerp(a.w, b.w, k), d: lerp(a.d, b.d, k), ox: lerp(a.ox ?? 0, b.ox ?? 0, k) };
    }
  }
  return rows[rows.length - 1];
};
export const sectionAt = (J: HJoints, rows: TorsoRow[], t: number, grow = 0): Section => {
  const r = rowAt(rows, t);
  return torsoSections(J, [{ ...r, w: r.w + grow, d: r.d + grow }])[0];
};

/** smooth outline polygon of a torso (or any section stack) in screen space */
export function torsoPath(secs: Section[], proj: Projector, bulge = 0): string {
  const { L, R } = sectionEdges(secs, proj);
  const left = L.map((p) => ({ x: p.x - bulge, y: p.y })), right = R.map((p) => ({ x: p.x + bulge, y: p.y }));
  return smoothPath([...left, ...right.reverse()], true, 0.9);
}

/** is a 3D surface direction facing the viewer */
export const facing = (proj: Projector, n: V3) => proj(n).z;

/** tapered limb between two 3D points */
export function limb(c: Ctx, a: V3, ra: number, b: V3, rb: number, m: Mat, o: ShadeOpts = {}) {
  const pa = c.proj(a), pb = c.proj(b);
  return shaded(c, capsule(pa, ra, pb, rb), m, o);
}

/** ribbon along a projected 3D chain */
export function chainPath(proj: Projector, pts: V3[], widths: number[], tip = false): string {
  return ribbon(pts.map((p) => to2(proj(p))), widths, { tip });
}

/** cloth sheet between two 3D edge polylines (e.g. left/right cape edges) */
export function sheetPath(proj: Projector, left: V3[], right: V3[], tension = 0.8): string {
  const L = left.map((p) => to2(proj(p))), R = right.map((p) => to2(proj(p))).reverse();
  return smoothPath([...L, ...R], true, tension);
}

/** unit frame around a weapon axis (rolled by `roll` degrees) */
export function axisFrame(axis: V3, roll = 0) {
  const ref = Math.abs(axis.y) > 0.92 ? ({ x: 0, y: 0, z: 1 } as V3) : ({ x: 0, y: -1, z: 0 } as V3);
  const p1 = norm3(cross3(axis, ref));
  const p2 = norm3(cross3(axis, p1));
  const c = Math.cos(roll * DEG), s = Math.sin(roll * DEG);
  return { axis, a: add3(mul3(p1, c), mul3(p2, s)), b: add3(mul3(p2, c), mul3(p1, -s)) };
}

/** Left-hand grip: solve the arm to a 3D target (e.g. a point on the weapon shaft). */
export function offhandIK(J: HJoints, d: HDims, side: 'L' | 'R', target: V3, weight: number) {
  const sh = side === 'L' ? J.shL : J.shR;
  const el0 = side === 'L' ? J.elL : J.elR, wr0 = side === 'L' ? J.wrL : J.wrR, hand0 = side === 'L' ? J.handL : J.handR;
  if (weight <= 0.001) return { el: el0, wr: wr0, hand: hand0 };
  const dir0 = norm3(sub3(hand0, sh));
  const want = sub3(target, mul3(dir0, 0)); // grip point = wrist + a little
  const toT = sub3(want, sh);
  const reach = Math.min(len3(toT), d.upper + d.fore - 2);
  const goal = add3(sh, mul3(norm3(toT), reach));
  const pole: V3 = { x: side === 'L' ? 0.9 : -0.9, y: 0.6, z: -0.3 };
  const r = ik2(sh, goal, d.upper, d.fore, pole);
  const el = add3(el0, mul3(sub3(r.mid, el0), weight));
  const wr = add3(wr0, mul3(sub3(r.end, wr0), weight));
  const fd = norm3(sub3(wr, el));
  return { el, wr, hand: add3(wr, mul3(fd, d.hand)) };
}

/** soft clamp helper for decor visibility */
export const vis01 = (z: number, k = 0.15) => clamp(z / k, 0, 1);
export const dotv = dot3;
export const Frame = React;
