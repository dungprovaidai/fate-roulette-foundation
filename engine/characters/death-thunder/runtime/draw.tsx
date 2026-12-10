// Shared 2.5D drawing kit: ring-lofted cel-shaded meshes, layered cel tubes, surface lines, glows.
// Everything is deterministic and renders to plain SVG so characters can drop into any Remotion composition.
import React from 'react';
import { DEG, V2, V3, View, add, cross, dot, len, makeView, mul, n1, norm, proj, projVec, spline3, sub, v3 } from './core';
import { Bands, Material, band, bands, lightDir2, lightVec, rimDirFor } from './style';
import type { LightingConfig, ResolvedProps } from './types';

export interface DrawCtx {
  view: View;
  light: V3;
  rimDir: V3;
  L: LightingConfig;
  L2: V2;
  ow: number; // outline width in rig units
  uid: string;
  frame: number;
  t: number;
}
export const makeCtx = (p: ResolvedProps, ow: number): DrawCtx => ({
  view: makeView(p.view),
  light: lightVec(p.lighting),
  rimDir: rimDirFor(p.lighting),
  L: p.lighting,
  L2: lightDir2(p.lighting),
  ow,
  uid: p.uid,
  frame: p.frame,
  t: p.t,
});

export interface Part { d: number; el: React.ReactNode }
export const Layered = ({ parts }: { parts: Part[] }) => (
  <>
    {[...parts].sort((a, b) => a.d - b.d).map((p, i) => (
      <React.Fragment key={i}>{p.el}</React.Fragment>
    ))}
  </>
);

// ------------------------------------------------------------------ rings & mesh
export interface Ring { c: V3; u: V3; v: V3; ru: number; rv: number }
const UP = v3(0, 1, 0);
/** Build rings along a polyline. mode 'hint': u follows `hint` (world up); 'transport': parallel transported frame. */
export function ringsAlong(pts: V3[], ru: (i: number, n: number) => number, rv: (i: number, n: number) => number, hint: V3 | ((i: number, n: number) => V3) = UP, mode: 'hint' | 'transport' = 'hint'): Ring[] {
  const n = pts.length;
  const out: Ring[] = [];
  let prevU: V3 = typeof hint === 'function' ? hint(0, n) : hint;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let t = norm(sub(b, a));
    if (len(sub(b, a)) < 1e-6) t = v3(1, 0, 0);
    const hv = typeof hint === 'function' ? hint(i, n) : hint;
    let ref = mode === 'hint' ? hv : prevU;
    if (Math.abs(dot(ref, t)) > 0.97) ref = mode === 'hint' ? v3(0, 0, 1) : prevU;
    let u = norm(sub(ref, mul(t, dot(ref, t))));
    if (len(u) < 1e-6) u = UP;
    prevU = u;
    out.push({ c: pts[i], u, v: cross(t, u), ru: ru(i, n), rv: rv(i, n) });
  }
  return out;
}

export interface MeshOpts {
  mat: Material;
  sides?: number;
  phase?: number;
  capStart?: boolean;
  capEnd?: boolean;
  sort?: boolean;
  double?: boolean;
  ow?: number;
  faceMat?: (i: number, j: number) => Material | null | undefined;
  skip?: (i: number, j: number) => boolean;
  edge?: { color: string; w: number; a: number };
  bias?: number;
  shadeBoost?: number; // add to lambert (e.g. emissive-ish)
  opacity?: number;
}
const fmt = (p: V2) => `${n1(p.x)} ${n1(p.y)}`;

export function mesh(rings: Ring[], ctx: DrawCtx, o: MeshOpts): Part {
  const sides = o.sides ?? 10;
  const R = rings.length;
  const phase = o.phase ?? 0;
  const ow = o.ow ?? ctx.ow;
  const w = ctx.view;
  const V: V3[][] = [];
  const S: { x: number; y: number; d: number }[][] = [];
  const cs: number[] = [], sn: number[] = [];
  for (let j = 0; j <= sides; j++) {
    const th = phase + (j / sides) * Math.PI * 2;
    cs.push(Math.cos(th));
    sn.push(Math.sin(th));
  }
  for (let i = 0; i < R; i++) {
    const r = rings[i];
    const rowV: V3[] = [], rowS: { x: number; y: number; d: number }[] = [];
    for (let j = 0; j <= sides; j++) {
      const p = add(r.c, add(mul(r.u, r.ru * cs[j]), mul(r.v, r.rv * sn[j])));
      rowV.push(p);
      rowS.push(proj(p, w));
    }
    V.push(rowV);
    S.push(rowS);
  }
  const defMat = bands(o.mat, ctx.L);
  const bandCache = new Map<Material, Bands>();
  const bandsOf = (m: Material) => {
    let b = bandCache.get(m);
    if (!b) { b = bands(m, ctx.L); bandCache.set(m, b); }
    return b;
  };
  interface Face { d: number; color: string; path: string }
  const faces: Face[] = [];
  let dSum = 0;
  const L = ctx.light;
  const lit = (n: V3, b: Bands) => band(b, o.shadeBoost ? { x: n.x, y: n.y + o.shadeBoost, z: n.z + o.shadeBoost } : n, L, ctx.L, ctx.rimDir);
  for (let i = 0; i < R - 1; i++) {
    const r0 = rings[i], r1 = rings[i + 1];
    const seg = sub(r1.c, r0.c);
    const sl = len(seg) || 1;
    const tg = mul(seg, 1 / sl);
    const slope = ((r1.ru + r1.rv) - (r0.ru + r0.rv)) / 2 / sl;
    for (let j = 0; j < sides; j++) {
      const th = phase + ((j + 0.5) / sides) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      const ru = (r0.ru + r1.ru) / 2 + 1e-3, rv = (r0.rv + r1.rv) / 2 + 1e-3;
      const uA = norm(add(r0.u, r1.u)), vA = norm(add(r0.v, r1.v));
      let n = norm(add(mul(uA, ct / ru), mul(vA, st / rv)));
      n = norm(sub(n, mul(tg, slope)));
      if (o.skip?.(i, j)) continue;
      const nv = projVec(n, w);
      if (nv.z < -0.03 && !o.double) continue;
      const a = S[i][j], b = S[i][j + 1], c = S[i + 1][j + 1], d = S[i + 1][j];
      const mt = o.faceMat?.(i, j);
      const nn = nv.z < 0 ? { x: -nv.x, y: -nv.y, z: -nv.z } : nv;
      const color = lit(nn, mt ? bandsOf(mt) : defMat);
      const dd = (a.d + b.d + c.d + d.d) / 4;
      dSum += dd;
      faces.push({ d: dd, color, path: `M${fmt(a)}L${fmt(b)}L${fmt(c)}L${fmt(d)}Z` });
    }
  }
  const cap = (ri: number, sign: number) => {
    const r = rings[ri];
    const nvec = mul(norm(sub(rings[Math.min(R - 1, ri + 1)].c, rings[Math.max(0, ri - 1)].c)), sign);
    const nv = projVec(nvec, w);
    if (nv.z < -0.03 && !o.double) return;
    const pts = S[ri].slice(0, sides).map(fmt);
    const dd = S[ri].reduce((s, q) => s + q.d, 0) / (sides + 1);
    faces.push({ d: dd + 0.01, color: lit(nv, defMat), path: `M${pts.join('L')}Z` });
    void r;
  };
  if (o.capStart) cap(0, -1);
  if (o.capEnd) cap(R - 1, 1);
  const op = o.opacity ?? 1;
  const all = faces.map((f) => f.path).join('');
  const seam = ow * 0.35;
  let body: React.ReactNode;
  if (o.sort) {
    faces.sort((a, b) => a.d - b.d);
    body = faces.map((f, k) => <path key={k} d={f.path} fill={f.color} stroke={o.edge ? o.edge.color : f.color} strokeWidth={o.edge ? o.edge.w : seam} strokeOpacity={o.edge ? o.edge.a : 1} strokeLinejoin="round" />);
  } else {
    const groups = new Map<string, string>();
    for (const f of faces) groups.set(f.color, (groups.get(f.color) ?? '') + f.path);
    body = [...groups.entries()].map(([color, d]) => <path key={color} d={d} fill={color} stroke={color} strokeWidth={seam} strokeLinejoin="round" />);
    if (o.edge) body = (<>{body}<path d={all} fill="none" stroke={o.edge.color} strokeWidth={o.edge.w} strokeOpacity={o.edge.a} strokeLinejoin="round" /></>);
  }
  const el = (
    <g opacity={op}>
      {ow > 0 && <path d={all} fill={o.mat.outline} stroke={o.mat.outline} strokeWidth={ow * 2} strokeLinejoin="round" />}
      {body}
    </g>
  );
  void defMat;
  return { d: (faces.length ? dSum / faces.length : 0) + (o.bias ?? 0), el };
}

/** Polyline of a ring-parameter curve, only the parts facing the camera. */
export function meshLines(rings: Ring[], thetas: number[], ctx: DrawCtx, o: { from?: number; to?: number; offset?: number } = {}): string {
  let d = '';
  const w = ctx.view;
  const a = o.from ?? 0, b = Math.min(rings.length - 1, o.to ?? rings.length - 1);
  for (const th of thetas) {
    const ct = Math.cos(th), st = Math.sin(th);
    let pen = false;
    for (let i = a; i <= b; i++) {
      const r = rings[i];
      const off = o.offset ?? 1;
      const p = add(r.c, add(mul(r.u, r.ru * ct * off), mul(r.v, r.rv * st * off)));
      const nrm = norm(add(mul(r.u, ct / (r.ru + 1e-3)), mul(r.v, st / (r.rv + 1e-3))));
      const vis = projVec(nrm, w).z > 0.05;
      if (!vis) { pen = false; continue; }
      const s = proj(p, w);
      d += `${pen ? 'L' : 'M'}${fmt(s)}`;
      pen = true;
    }
  }
  return d;
}

// ------------------------------------------------------------------ tube (limbs, tails, strands)
export interface TubeOpts { ow?: number; capStart?: boolean; capEnd?: boolean; sub?: number; rimOn?: boolean; noLight?: boolean; opacity?: number }
export function tube(pts3: V3[], radii: number[], m: Material, ctx: DrawCtx, o: TubeOpts = {}): Part {
  const sub_ = o.sub ?? (pts3.length > 2 ? 4 : 1);
  let P3 = pts3;
  let R = radii;
  if (sub_ > 1 && pts3.length > 2) {
    P3 = spline3(pts3, sub_);
    R = P3.map((_, k) => {
      const f = (k / (P3.length - 1)) * (radii.length - 1);
      const i0 = Math.min(radii.length - 2, Math.floor(f));
      return radii[i0] + (radii[i0 + 1] - radii[i0]) * (f - i0);
    });
  } else if (pts3.length === 2 && sub_ > 1) {
    P3 = [pts3[0], pts3[1]];
  }
  const S = P3.map((p) => proj(p, ctx.view));
  const n = S.length;
  const ow = o.ow ?? ctx.ow;
  const b = bands(m, ctx.L);
  const T: V2[] = S.map((_, k) => {
    const a = S[Math.max(0, k - 1)], c = S[Math.min(n - 1, k + 1)];
    let dx = c.x - a.x, dy = c.y - a.y;
    const l = Math.hypot(dx, dy);
    if (l < 1e-6) { dx = 0; dy = 1; } else { dx /= l; dy /= l; }
    return { x: dx, y: dy };
  });
  const poly = (shiftK: number, rk: number, add_ = 0) => {
    const Lf: V2[] = [], Rt: V2[] = [];
    for (let k = 0; k < n; k++) {
      const r = R[k] * rk + add_;
      const sx = S[k].x + ctx.L2.x * shiftK * R[k], sy = S[k].y + ctx.L2.y * shiftK * R[k];
      Lf.push({ x: sx - T[k].y * r, y: sy + T[k].x * r });
      Rt.push({ x: sx + T[k].y * r, y: sy - T[k].x * r });
    }
    const pts: V2[] = [...Lf];
    const arc = (k: number, sgn: number, from: V2, rr: number) => {
      const t = T[k];
      const cx = S[k].x + ctx.L2.x * shiftK * R[k], cy = S[k].y + ctx.L2.y * shiftK * R[k];
      const nx = -t.y * sgn, ny = t.x * sgn;
      void from;
      for (let q = 1; q < 6; q++) {
        const ph = (q / 6) * Math.PI;
        pts.push({ x: cx + (nx * Math.cos(ph) + t.x * sgn * Math.sin(ph)) * rr, y: cy + (ny * Math.cos(ph) + t.y * sgn * Math.sin(ph)) * rr });
      }
    };
    if (o.capEnd !== false) arc(n - 1, 1, Lf[n - 1], R[n - 1] * rk + add_);
    for (let k = n - 1; k >= 0; k--) pts.push(Rt[k]);
    if (o.capStart !== false) {
      const t = T[0];
      const cx = S[0].x + ctx.L2.x * shiftK * R[0], cy = S[0].y + ctx.L2.y * shiftK * R[0];
      const rr = R[0] * rk + add_;
      for (let q = 1; q < 6; q++) {
        const ph = (q / 6) * Math.PI;
        // from right side around the back to the left side
        pts.push({ x: cx + (t.y * Math.cos(ph) - t.x * Math.sin(ph)) * rr, y: cy + (-t.x * Math.cos(ph) - t.y * Math.sin(ph)) * rr });
      }
    }
    return 'M' + pts.map(fmt).join('L') + 'Z';
  };
  const dep = S.reduce((s, q) => s + q.d, 0) / n;
  const el = (
    <g opacity={o.opacity ?? 1}>
      {ow > 0 && <path d={poly(0, 1, ow)} fill={m.outline} />}
      <path d={poly(0, 1)} fill={b.shade} />
      <path d={poly(0.24, 0.76)} fill={b.mid} />
      {!o.noLight && <path d={poly(0.5, 0.3)} fill={b.light} />}
      {(o.rimOn ?? ctx.L.rimStrength > 0.3) && <path d={poly(-0.88, 0.13)} fill={b.rim} opacity={0.55 * ctx.L.rimStrength} />}
    </g>
  );
  return { d: dep, el };
}

// ------------------------------------------------------------------ small helpers
export const pathOf = (pts: V2[], close = false) => 'M' + pts.map(fmt).join('L') + (close ? 'Z' : '');
export const smoothPath = (pts: V2[], close = false) => {
  if (pts.length < 3) return pathOf(pts, close);
  let d = `M${fmt(pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${fmt(c1)} ${fmt(c2)} ${fmt(p2)}`;
  }
  return d + (close ? 'Z' : '');
};
export const P2 = (p: V3, ctx: DrawCtx) => proj(p, ctx.view);
export const polyline3 = (pts: V3[], ctx: DrawCtx) => pathOf(pts.map((p) => proj(p, ctx.view)));

export const Glow = ({ id, x, y, r, color, a = 1, inner = '#ffffff' }: { id: string; x: number; y: number; r: number; color: string; a?: number; inner?: string }) => (
  <g opacity={a}>
    <defs>
      <radialGradient id={id}>
        <stop offset="0" stopColor={inner} stopOpacity="1" />
        <stop offset="0.25" stopColor={color} stopOpacity="0.85" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx={n1(x)} cy={n1(y)} r={n1(r)} fill={`url(#${id})`} />
  </g>
);

export const GroundShadow = ({ rx, ry, opacity = 0.4 }: { rx: number; ry: number; opacity?: number }) => (
  <g>
    <ellipse cx={0} cy={0} rx={rx} ry={ry} fill="#05030c" opacity={opacity * 0.5} />
    <ellipse cx={0} cy={0} rx={rx * 0.62} ry={ry * 0.6} fill="#05030c" opacity={opacity * 0.6} />
  </g>
);

/** an ellipse lying on the ground plane (y=0) around a 3D center, respecting view yaw */
export function groundRing(c: V3, r: number, ctx: DrawCtx, steps = 40): string {
  const pts: V2[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push(proj({ x: c.x + Math.cos(a) * r, y: c.y, z: c.z + Math.sin(a) * r }, ctx.view));
  }
  return pathOf(pts, true);
}

/** Jagged deterministic lightning between two points (screen/rig space). */
export function boltPath(a: V2, b: V2, seed: number, jag: number, segs = 14, rnd: (s: number) => number): string {
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l, ny = dx / l;
  let d = `M${fmt(a)}`;
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = (rnd(seed * 131 + i) - 0.5) * 2 * jag * Math.sin(t * Math.PI) ;
    d += `L${fmt({ x: a.x + dx * t + nx * off, y: a.y + dy * t + ny * off })}`;
  }
  return d + `L${fmt(b)}`;
}

export const degToRad = (d: number) => d * DEG;
