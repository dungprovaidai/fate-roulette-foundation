// Painterly cel-shading toolkit shared by every Fate Roulette character package.
// Every surface is a vector path; shading is built from offset-crescents of the same silhouette (shade / highlight / rim),
// clipped to the silhouette and finished with a coloured outline. All output is deterministic SVG.
import React from 'react';
import { clamp, hash, noise1 } from '../../../core/math';
import { Projector, makeProj, P2, V3 } from './vec3';

// ---------- colour ----------
export const hex2rgb = (c: string): [number, number, number] => {
  let h = c.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgb2hex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number) => {
  const A = hex2rgb(a), B = hex2rgb(b);
  return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
};
export const dark = (c: string, k: number) => mix(c, '#05030a', k);
export const lite = (c: string, k: number) => mix(c, '#ffffff', k);

// ---------- lighting ----------
export interface Lighting {
  name: string;
  key: { x: number; y: number };      // unit vector pointing TOWARD the key light (screen space)
  keyColor: string;
  rimDir: { x: number; y: number };   // unit vector toward the rim light
  rimColor: string;
  rim: number;                        // 0..1 rim opacity
  ambient: string;                    // shadow tint
  shadow: number;                     // 0..1 shadow depth
  ground: string;                     // contact-shadow colour
  glow: number;                       // atmospheric glow behind character 0..1
  glowColor: string;
}
const nv = (x: number, y: number) => { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; };
export const LIGHTING: Record<string, Lighting> = {
  neutral: { name: 'neutral', key: nv(-0.5, -0.85), keyColor: '#fff4e0', rimDir: nv(0.8, -0.2), rimColor: '#dfe9ff', rim: 0.25, ambient: '#3a3550', shadow: 0.62, ground: '#000000', glow: 0, glowColor: '#ffffff' },
  cinematic: { name: 'cinematic', key: nv(-0.72, -0.55), keyColor: '#ffc98a', rimDir: nv(0.9, -0.3), rimColor: '#5fe0ff', rim: 0.75, ambient: '#1c1840', shadow: 1, ground: '#000000', glow: 0.5, glowColor: '#2a4f9c' },
};
export type LightingName = keyof typeof LIGHTING | string;
export const resolveLighting = (l: LightingName | Lighting | undefined, facing: number): Lighting => {
  const base = typeof l === 'object' && l ? l : LIGHTING[(l as string) ?? 'neutral'] ?? LIGHTING.neutral;
  return facing < 0 ? { ...base, key: { x: -base.key.x, y: base.key.y }, rimDir: { x: -base.rimDir.x, y: base.rimDir.y } } : base;
};

// ---------- materials ----------
export interface Mat { base: string; shade: string; hi: string; line: string; rim: string }
export function mat(base: string, L: Lighting, o: Partial<Mat> = {}): Mat {
  const deep = mix(dark(base, 0.42), L.ambient, 0.3);
  return {
    base,
    shade: o.shade ?? mix(base, deep, 0.45 + 0.55 * L.shadow),
    hi: o.hi ?? mix(mix(base, L.keyColor, 0.42), '#ffffff', 0.1),
    line: o.line ?? mix(dark(base, 0.7), '#0a0614', 0.35),
    rim: o.rim ?? L.rimColor,
  };
}

// ---------- render context ----------
export class Ctx {
  n = 0;
  proj: Projector;
  constructor(public prefix: string, public L: Lighting, public yaw: number, public frame: number) {
    this.proj = makeProj(yaw);
  }
  id() { return `${this.prefix}${(this.n++).toString(36)}`; }
}

export const f1 = (n: number) => Math.round(n * 10) / 10;
export interface Pt { x: number; y: number }

// ---------- path builders (absolute coordinates only, so they can be offset by shiftPath) ----------
export const poly = (pts: Pt[], close = true) => 'M' + pts.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' L') + (close ? ' Z' : '');

export function smoothPath(pts: Pt[], closed = false, tension = 1): string {
  const n = pts.length;
  if (n < 3) return poly(pts, closed);
  const g = (i: number) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  let d = `M${f1(pts[0].x)},${f1(pts[0].y)}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    const k = tension / 6;
    d += ` C${f1(p1.x + (p2.x - p0.x) * k)},${f1(p1.y + (p2.y - p0.y) * k)} ${f1(p2.x - (p3.x - p1.x) * k)},${f1(p2.y - (p3.y - p1.y) * k)} ${f1(p2.x)},${f1(p2.y)}`;
  }
  return d + (closed ? ' Z' : '');
}

/** Offset every coordinate of an absolute M/L/C/Q path. */
export function shiftPath(d: string, dx: number, dy: number): string {
  let i = 0;
  return d.replace(/([MLCQZ])|(-?\d*\.?\d+(?:e-?\d+)?)/g, (m, cmd) => {
    if (cmd) { i = 0; return cmd; }
    const v = parseFloat(m) + (i++ % 2 === 0 ? dx : dy);
    return String(f1(v));
  });
}

/** Tapered capsule polygon between two projected points. */
export function capsule(a: Pt, ra: number, b: Pt, rb: number, seg = 7): string {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.001) { const pts: Pt[] = []; for (let i = 0; i < 12; i++) pts.push({ x: a.x + Math.cos((i / 12) * 6.2832) * ra, y: a.y + Math.sin((i / 12) * 6.2832) * ra }); return poly(pts); }
  const phi = Math.atan2(dy, dx);
  const psi = Math.acos(clamp((ra - rb) / len, -1, 1));
  const pts: Pt[] = [];
  for (let i = 0; i <= seg; i++) { const an = phi - psi + (2 * psi * i) / seg; pts.push({ x: b.x + Math.cos(an) * rb, y: b.y + Math.sin(an) * rb }); }
  for (let i = 0; i <= seg + 1; i++) { const an = phi + psi + ((2 * Math.PI - 2 * psi) * i) / (seg + 1); pts.push({ x: a.x + Math.cos(an) * ra, y: a.y + Math.sin(an) * ra }); }
  return poly(pts);
}

/** Smooth tapered ribbon along a polyline (tentacles, hair, cloth, tails). tipPoint closes the end with a point. */
export function ribbon(pts: Pt[], widths: number[], opts: { tip?: boolean; tension?: number } = {}): string {
  const n = pts.length;
  const L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b.x - a.x, ty = b.y - a.y;
    const l = Math.hypot(tx, ty) || 1;
    tx /= l; ty /= l;
    const w = widths[i];
    L.push({ x: pts[i].x - ty * w, y: pts[i].y + tx * w });
    R.push({ x: pts[i].x + ty * w, y: pts[i].y - tx * w });
  }
  const loop = [...L, ...(opts.tip ? [{ x: pts[n - 1].x + (pts[n - 1].x - pts[n - 2].x) * 0.6, y: pts[n - 1].y + (pts[n - 1].y - pts[n - 2].y) * 0.6 }] : []), ...R.reverse()];
  return smoothPath(loop, true, opts.tension ?? 1);
}

// ---------- shaded surface ----------
export interface ShadeOpts { k?: number; hk?: number; rk?: number; lw?: number; noLine?: boolean; noRim?: boolean; opacity?: number; hiOpacity?: number }
/** The core painterly surface: base fill + shadow crescent + key highlight + rim light + coloured outline. */
export function shaded(c: Ctx, d: string, m: Mat, o: ShadeOpts = {}): React.ReactElement {
  const id = c.id();
  const k = o.k ?? 7, hk = o.hk ?? k * 0.5, rk = o.rk ?? k * 0.4;
  const { key, rimDir, rim, rimColor } = c.L;
  return (
    <g opacity={o.opacity}>
      <clipPath id={id}><path d={d} /></clipPath>
      <path d={d} fill={m.base} />
      <g clipPath={`url(#${id})`}>
        <path d={`${d} ${shiftPath(d, key.x * k, key.y * k)}`} fill={m.shade} fillRule="evenodd" />
        <path d={`${d} ${shiftPath(d, -key.x * hk, -key.y * hk)}`} fill={m.hi} fillRule="evenodd" opacity={o.hiOpacity ?? 0.75} />
        {!o.noRim && rim > 0.01 && <path d={`${d} ${shiftPath(d, -rimDir.x * rk, -rimDir.y * rk)}`} fill={rimColor} fillRule="evenodd" opacity={rim * 0.8} />}
      </g>
      {!o.noLine && <path d={d} fill="none" stroke={m.line} strokeWidth={o.lw ?? 2.4} strokeLinejoin="round" />}
    </g>
  );
}
/** Clip arbitrary decoration to a silhouette path. */
export function clipped(c: Ctx, d: string, children: React.ReactNode): React.ReactElement {
  const id = c.id();
  return <g><clipPath id={id}><path d={d} /></clipPath><g clipPath={`url(#${id})`}>{children}</g></g>;
}

export function rgrad(c: Ctx, stops: [number, string, number][], o: { cx?: number; cy?: number; r?: number; fx?: number; fy?: number } = {}): [React.ReactElement, string] {
  const id = c.id();
  return [
    <radialGradient key={id} id={id} gradientUnits="userSpaceOnUse" cx={o.cx ?? 0} cy={o.cy ?? 0} r={o.r ?? 1} fx={o.fx ?? o.cx ?? 0} fy={o.fy ?? o.cy ?? 0}>
      {stops.map(([off, col, op], i) => <stop key={i} offset={off} stopColor={col} stopOpacity={op} />)}
    </radialGradient>,
    `url(#${id})`,
  ];
}
export function lgrad(c: Ctx, stops: [number, string, number][], a: Pt, b: Pt): [React.ReactElement, string] {
  const id = c.id();
  return [
    <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1={a.x} y1={a.y} x2={b.x} y2={b.y}>
      {stops.map(([off, col, op], i) => <stop key={i} offset={off} stopColor={col} stopOpacity={op} />)}
    </linearGradient>,
    `url(#${id})`,
  ];
}
export function blurFilter(c: Ctx, std: number): [React.ReactElement, string] {
  const id = c.id();
  return [<filter key={id} id={id} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={std} /></filter>, `url(#${id})`];
}

// ---------- depth-sorted layer list ----------
export class Layers {
  items: { z: number; n: React.ReactNode; i: number }[] = [];
  add(z: number, n: React.ReactNode) { this.items.push({ z, n, i: this.items.length }); return this; }
  render(): React.ReactNode[] {
    return [...this.items].sort((a, b) => a.z - b.z || a.i - b.i).map((it) => <React.Fragment key={it.i}>{it.n}</React.Fragment>);
  }
}

export const to2 = (p: P2): Pt => ({ x: p.x, y: p.y });
export const seeded = (seed: number, i: number) => hash(seed * 7919 + i * 104729);
export { noise1 };
export type { V3 };
