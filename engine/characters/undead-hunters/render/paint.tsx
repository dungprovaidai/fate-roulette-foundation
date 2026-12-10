import React, { type ReactNode } from 'react';
import { clamp, f2, mix, type Pt } from '../core/math';
import type { DrawCtx, Light, LightingConfig } from '../core/types';

// ---------------------------------------------------------------- paths ---
export const P2 = (x: number, y: number): Pt => ({ x, y });
const pt = (p: Pt) => `${f2(p.x)} ${f2(p.y)}`;

export function closed(pts: Pt[], k = 1): string {
  const n = pts.length;
  if (n < 3) return '';
  let d = `M${pt(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = { x: p1.x + ((p2.x - p0.x) / 6) * k, y: p1.y + ((p2.y - p0.y) / 6) * k };
    const c2 = { x: p2.x - ((p3.x - p1.x) / 6) * k, y: p2.y - ((p3.y - p1.y) / 6) * k };
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return d + 'Z';
}
export function open(pts: Pt[], k = 1, move = true): string {
  const n = pts.length;
  if (n < 2) return '';
  let d = move ? `M${pt(pts[0])}` : '';
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const c1 = { x: p1.x + ((p2.x - p0.x) / 6) * k, y: p1.y + ((p2.y - p0.y) / 6) * k };
    const c2 = { x: p2.x - ((p3.x - p1.x) / 6) * k, y: p2.y - ((p3.y - p1.y) / 6) * k };
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return d;
}
export const poly = (pts: Pt[], close = true) => 'M' + pts.map(pt).join('L') + (close ? 'Z' : '');

/** Tapered, slightly bulged limb capsule between two screen points. */
export function capsule(a: Pt, b: Pt, ra: number, rb: number, bulge = 0): string {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
  if (L < 0.01) return `M${f2(a.x - ra)} ${f2(a.y)}a${f2(ra)} ${f2(ra)} 0 1 0 ${f2(ra * 2)} 0a${f2(ra)} ${f2(ra)} 0 1 0 ${f2(-ra * 2)} 0Z`;
  const nx = -dy / L, ny = dx / L;
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const rm = (ra + rb) / 2 + bulge;
  const q = (p0: Pt, p1: Pt, p2: Pt) => {
    const c = { x: 2 * p1.x - (p0.x + p2.x) / 2, y: 2 * p1.y - (p0.y + p2.y) / 2 };
    return `Q${pt(c)} ${pt(p2)}`;
  };
  const A1 = { x: a.x + nx * ra, y: a.y + ny * ra }, M1 = { x: m.x + nx * rm, y: m.y + ny * rm }, B1 = { x: b.x + nx * rb, y: b.y + ny * rb };
  const A2 = { x: a.x - nx * ra, y: a.y - ny * ra }, M2 = { x: m.x - nx * rm, y: m.y - ny * rm }, B2 = { x: b.x - nx * rb, y: b.y - ny * rb };
  return `M${pt(A1)}${q(A1, M1, B1)}A${f2(rb)} ${f2(rb)} 0 0 0 ${pt(B2)}${q(B2, M2, A2)}A${f2(ra)} ${f2(ra)} 0 0 0 ${pt(A1)}Z`;
}

// ---------------------------------------------------------------- light ---
export function makeLight(cfg: 'neutral' | 'cinematic' | LightingConfig | undefined, flip: number): Light {
  const c: LightingConfig = typeof cfg === 'string' ? { preset: cfg } : cfg || {};
  const preset = c.preset || 'cinematic';
  const cin = preset === 'cinematic';
  const ang = ((c.angle ?? (cin ? -42 : -125)) * Math.PI) / 180;
  return {
    dx: Math.cos(ang) * flip, dy: Math.sin(ang),
    key: c.key || (cin ? '#ffd7a6' : '#fff2e0'), rim: c.rim || (cin ? '#62d4ff' : '#cfe0ff'),
    amb: c.ambient ?? (cin ? 0.35 : 0.6), shade: c.shade ?? (cin ? 0.92 : 0.7),
    shadeSize: cin ? 1.15 : 1, rimSize: cin ? 1.3 : 0.8,
    tint: c.tint || (cin ? '#0b0620' : '#2a2040'), tintAmt: cin ? 0.3 : 0.1, preset, glowBoost: cin ? 1.25 : 1,
  };
}

export const shd = (col: string, L: Light, k = 0.5) => mix(col, L.tint, clamp(k + L.tintAmt * 0.5, 0, 0.92));
export const hil = (col: string, k = 0.25) => mix(col, '#fff6e6', k);

export interface SOpts {
  line?: string | null; lw?: number; k?: number; rk?: number; shade?: string; rim?: boolean | string; hatch?: boolean;
  op?: number; noShade?: boolean; shadeAmt?: number; lineOp?: number;
}
let _cnt = 0;
void _cnt;

/** Cel-shaded vector shape: base fill + masked shadow crescent + hatch + rim light + coloured outline. */
function bboxOf(d: string): [number, number, number, number] | null {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const re = /([MLQCA])([^MLQCAZmlqcaz]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    const n = m[2].trim().split(/[\s,]+/).map(Number).filter((v) => !isNaN(v));
    const from = m[1] === 'A' ? Math.max(0, n.length - 2) : 0;
    for (let i = from; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
  }
  return x0 > x1 ? null : [x0, y0, x1, y1];
}
function offscreen(c: DrawCtx, d: string): boolean {
  if (!c.cull) return false;
  const b = bboxOf(d);
  if (!b) return false;
  return b[2] < c.cull[0] || b[0] > c.cull[2] || b[3] < c.cull[1] || b[1] > c.cull[3];
}

export function S(c: DrawCtx, d: string, fill: string, o: SOpts = {}): ReactNode {
  if (offscreen(c, d)) return null;
  const L = c.light;
  const k = (o.k ?? 2.4) * L.shadeSize, rk = (o.rk ?? 1.0) * L.rimSize;
  const lx = L.dx, ly = L.dy;
  const shadeCol = o.shade || shd(fill, L, 0.52);
  const line = o.line === undefined ? shd(fill, L, 0.82) : o.line;
  const bb = bboxOf(d) || [-50, -50, 50, 50];
  const pad = 12;
  const mx = bb[0] - pad, my = bb[1] - pad, mw = bb[2] - bb[0] + pad * 2, mh = bb[3] - bb[1] + pad * 2;
  const nodes: ReactNode[] = [<path key="b" d={d} fill={fill} />];
  if (!o.noShade) {
    const m1 = c.n();
    nodes.push(
      <mask key="m1" id={m1}>
        <rect x={f2(mx)} y={f2(my)} width={f2(mw)} height={f2(mh)} fill="#fff" />
        <path d={d} fill="#000" transform={`translate(${f2(lx * k)} ${f2(ly * k)})`} />
      </mask>,
      <path key="s" d={d} fill={shadeCol} mask={`url(#${m1})`} opacity={clamp((o.shadeAmt ?? 1) * L.shade + 0.15, 0, 1)} />,
    );
    if (o.hatch) nodes.push(<path key="h" d={d} fill={`url(#${c.uid}-hatch)`} mask={`url(#${m1})`} opacity="0.45" />);
  }
  if (o.rim !== false && !o.noShade) {
    const m2 = c.n();
    const rc = typeof o.rim === 'string' ? o.rim : mix(fill, L.rim, 0.75);
    nodes.push(
      <mask key="m2" id={m2}>
        <rect x={f2(mx)} y={f2(my)} width={f2(mw)} height={f2(mh)} fill="#fff" />
        <path d={d} fill="#000" transform={`translate(${f2(-lx * rk)} ${f2(-ly * rk)})`} />
      </mask>,
      <path key="r" d={d} fill={rc} mask={`url(#${m2})`} opacity={L.preset === 'cinematic' ? 0.6 : 0.4} />,
    );
  }
  if (line) nodes.push(<path key="l" d={d} fill="none" stroke={line} strokeWidth={o.lw ?? 0.9} strokeLinejoin="round" strokeLinecap="round" opacity={o.lineOp ?? 1} />);
  return <g opacity={o.op}>{nodes}</g>;
}

/** Linear gradient helper: returns [paint, node]. */
export function grad(c: DrawCtx, stops: [number, string, number?][], x1: number, y1: number, x2: number, y2: number): [string, ReactNode] {
  const id = c.n();
  return [
    `url(#${id})`,
    <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
      {stops.map(([o, col, op], i) => <stop key={i} offset={o} stopColor={col} stopOpacity={op ?? 1} />)}
    </linearGradient>,
  ];
}
export function radial(c: DrawCtx, stops: [number, string, number?][], cx: number, cy: number, r: number): [string, ReactNode] {
  const id = c.n();
  return [
    `url(#${id})`,
    <radialGradient key={id} id={id} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={r}>
      {stops.map(([o, col, op], i) => <stop key={i} offset={o} stopColor={col} stopOpacity={op ?? 1} />)}
    </radialGradient>,
  ];
}

export function Defs({ uid }: { uid: string }) {
  return (
    <defs>
      <pattern id={`${uid}-hatch`} width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <rect width="2.2" height="2.2" fill="#000" opacity="0" />
        <line x1="0" y1="0" x2="0" y2="2.2" stroke="#12081f" strokeWidth="0.55" opacity="0.55" />
      </pattern>
      <filter id={`${uid}-b1`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.2" /></filter>
      <filter id={`${uid}-b3`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.4" /></filter>
      <filter id={`${uid}-b8`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9" /></filter>
    </defs>
  );
}
export const blur = (c: DrawCtx, n: 1 | 3 | 8) => `url(#${c.uid}-b${n})`;

/** true when a screen point (character units) is inside the active crop window (always true when no crop). Use before raw filtered elements. */
export const inView = (c: DrawCtx, x: number, y: number, m = 6) => !c.cull || (x > c.cull[0] - m && x < c.cull[2] + m && y > c.cull[1] - m && y < c.cull[3] + m);

/** Filter-free soft glow (radial gradient ellipse). Robust in every renderer and crop. */
export function soft(c: DrawCtx, cx: number, cy: number, rx: number, ry: number, col: string, op = 1, key?: string): ReactNode {
  const id = c.n();
  return (
    <g key={key}>
      <radialGradient id={id}><stop offset="0" stopColor={col} stopOpacity={op} /><stop offset="0.55" stopColor={col} stopOpacity={op * 0.45} /><stop offset="1" stopColor={col} stopOpacity="0" /></radialGradient>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id})`} />
    </g>
  );
}
