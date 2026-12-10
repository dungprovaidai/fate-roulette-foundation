import React, { type ReactNode } from 'react';
import { TAU, clamp, f2, h2, lerp, mix, sstep, type Pt } from '../core/math';
import type { DrawCtx } from '../core/types';
import { blur } from '../render/paint';
import { closed, open, poly } from '../render/paint';

const P = (x: number, y: number): Pt => ({ x, y });

/** Procedural bat silhouette. `flap` in [-1,1]. */
export function bat(key: string, x: number, y: number, s: number, flap: number, rotDeg: number, col = '#120a1c', eye = '#ff2a4a', op = 1): ReactNode {
  const wing = (m: number) => {
    const pts = [P(0.22, -0.1), P(0.95, -0.55 - 0.85 * flap), P(2.05, -0.15 - 1.15 * flap), P(1.62, 0.32 - 0.45 * flap), P(1.28, 0.12 - 0.1 * flap), P(0.95, 0.52 - 0.15 * flap), P(0.62, 0.22), P(0.2, 0.55)];
    return poly(pts.map((p) => P(p.x * m, p.y)));
  };
  return (
    <g key={key} transform={`translate(${f2(x)} ${f2(y)}) rotate(${f2(rotDeg)}) scale(${f2(s)})`} opacity={op}>
      <path d={wing(1)} fill={col} stroke="#3a1f55" strokeWidth="0.06" strokeLinejoin="round" />
      <path d={wing(-1)} fill={col} stroke="#3a1f55" strokeWidth="0.06" strokeLinejoin="round" />
      <ellipse cx="0" cy="0.18" rx="0.3" ry="0.5" fill={col} stroke="#3a1f55" strokeWidth="0.05" />
      <path d="M-0.22 -0.28L-0.3 -0.72L-0.06 -0.4ZM0.22 -0.28L0.3 -0.72L0.06 -0.4Z" fill={col} />
      <circle cx="-0.1" cy="-0.1" r="0.045" fill={eye} /><circle cx="0.1" cy="-0.1" r="0.045" fill={eye} />
    </g>
  );
}

/** Flame tongue. */
export function flame(key: string, x: number, y: number, w: number, h: number, ph: number, c1: string, c2: string, c3 = '#fff6d8'): ReactNode {
  const sw = Math.sin(ph) * w * 0.4, sw2 = Math.sin(ph * 1.7 + 1) * w * 0.3;
  const outer = `M${f2(x - w)} ${f2(y)}C${f2(x - w * 1.15)} ${f2(y - h * 0.38)} ${f2(x - w * 0.3 + sw2)} ${f2(y - h * 0.68)} ${f2(x + sw)} ${f2(y - h)}C${f2(x + w * 0.35 + sw2)} ${f2(y - h * 0.64)} ${f2(x + w * 1.15)} ${f2(y - h * 0.36)} ${f2(x + w)} ${f2(y)}Q${f2(x)} ${f2(y + w * 0.5)} ${f2(x - w)} ${f2(y)}Z`;
  const inner = `M${f2(x - w * 0.55)} ${f2(y)}C${f2(x - w * 0.6)} ${f2(y - h * 0.3)} ${f2(x - w * 0.1 + sw2 * 0.5)} ${f2(y - h * 0.5)} ${f2(x + sw * 0.6)} ${f2(y - h * 0.72)}C${f2(x + w * 0.2)} ${f2(y - h * 0.45)} ${f2(x + w * 0.6)} ${f2(y - h * 0.3)} ${f2(x + w * 0.55)} ${f2(y)}Z`;
  const core = `M${f2(x - w * 0.25)} ${f2(y)}Q${f2(x + sw * 0.3)} ${f2(y - h * 0.45)} ${f2(x + sw * 0.3)} ${f2(y - h * 0.46)}Q${f2(x + w * 0.3)} ${f2(y - h * 0.2)} ${f2(x + w * 0.25)} ${f2(y)}Z`;
  return <g key={key}><path d={outer} fill={c1} /><path d={inner} fill={c2} /><path d={core} fill={c3} opacity="0.9" /></g>;
}

/** Silk ribbon with twisting cross-section: alternating front/back faces. */
export function ribbon(c: DrawCtx, key: string, pts: Pt[], o: { w: number; front: string; back: string; edge?: string; twist?: number; phase?: number; taper?: number; tail?: boolean; gold?: string }): ReactNode {
  const n = pts.length - 1;
  const segs: ReactNode[] = [];
  const widths: number[] = [], nx: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    nx.push(P(-dy / L, dx / L));
    const u = i / n;
    const tw = Math.cos((o.phase ?? 0) + u * (o.twist ?? 4) * Math.PI - c.t * 3.1);
    widths.push(o.w * (1 - (o.taper ?? 0.45) * u) * (0.25 + 0.75 * Math.abs(tw)) * (i === n && o.tail ? 0.8 : 1));
    if (i === n) widths[i] *= 0.6;
    (nx[i] as any).s = tw >= 0 ? 1 : -1;
  }
  for (let i = 0; i < n; i++) {
    const quad = [
      P(pts[i].x + nx[i].x * widths[i], pts[i].y + nx[i].y * widths[i]), P(pts[i + 1].x + nx[i + 1].x * widths[i + 1], pts[i + 1].y + nx[i + 1].y * widths[i + 1]),
      P(pts[i + 1].x - nx[i + 1].x * widths[i + 1], pts[i + 1].y - nx[i + 1].y * widths[i + 1]), P(pts[i].x - nx[i].x * widths[i], pts[i].y - nx[i].y * widths[i]),
    ];
    const front = (nx[i] as any).s > 0;
    const shade = 0.12 + 0.25 * ((i % 2) * 0.4);
    segs.push(<path key={i} d={poly(quad)} fill={mix(front ? o.front : o.back, '#12041a', shade * (front ? 0.3 : 0.8))} stroke={o.edge || '#5a0a16'} strokeWidth="0.35" strokeLinejoin="round" />);
    if (o.gold && i % 3 === 1) segs.push(<path key={'g' + i} d={poly([quad[0], quad[1]], false)} stroke={o.gold} strokeWidth="0.7" opacity="0.85" />);
  }
  return <g key={key}>{segs}</g>;
}

/** Glowing tapered tendril along a poly-line. */
export function tendril(c: DrawCtx, key: string, pts: Pt[], w: number, col: string, core: string, glow = true): ReactNode {
  const n = pts.length - 1;
  const d = open(pts, 1);
  return (
    <g key={key} strokeLinecap="round" fill="none">
      {glow && <path d={d} stroke={col} strokeWidth={w * 4.6} opacity="0.12" />}
      {glow && <path d={d} stroke={col} strokeWidth={w * 2.8} opacity="0.2" />}
      {pts.slice(0, -1).map((p, i) => {
        const u = i / n;
        const ww = w * (1 - u * 0.85);
        return <path key={i} d={`M${f2(p.x)} ${f2(p.y)}L${f2(pts[i + 1].x)} ${f2(pts[i + 1].y)}`} stroke={col} strokeWidth={ww * 1.5} />;
      })}
      {pts.slice(0, -1).map((p, i) => {
        const u = i / n;
        return <path key={'c' + i} d={`M${f2(p.x)} ${f2(p.y)}L${f2(pts[i + 1].x)} ${f2(pts[i + 1].y)}`} stroke={core} strokeWidth={w * (1 - u * 0.9) * 0.5} />;
      })}
    </g>
  );
}

/** Ground sigil in perspective (ellipse), abstract rune strokes (no readable text). */
export function sigil(c: DrawCtx, key: string, cx: number, cy: number, r: number, t: number, col: string, o: { sq?: number; rays?: number; alpha?: number; inner?: boolean } = {}): ReactNode {
  const sq = o.sq ?? 0.24;
  const a = o.alpha ?? 1;
  const rays = o.rays ?? 12;
  const tf = `translate(${f2(cx)} ${f2(cy)}) scale(1 ${sq})`;
  const marks: ReactNode[] = [];
  for (let i = 0; i < rays; i++) {
    const ang = (i / rays) * TAU + t * 0.5;
    const r1 = r * 0.74, r2 = r * 0.92;
    const k = h2(7, i);
    marks.push(<path key={i} d={`M${f2(Math.cos(ang) * r1)} ${f2(Math.sin(ang) * r1)}L${f2(Math.cos(ang + 0.05) * r2)} ${f2(Math.sin(ang + 0.05) * r2)}M${f2(Math.cos(ang - 0.07) * (r1 + (r2 - r1) * k))} ${f2(Math.sin(ang - 0.07) * (r1 + (r2 - r1) * k))}L${f2(Math.cos(ang + 0.1) * (r1 + (r2 - r1) * (1 - k)))} ${f2(Math.sin(ang + 0.1) * (r1 + (r2 - r1) * (1 - k)))}`} stroke={col} strokeWidth="1.4" fill="none" />);
  }
  const star: string[] = [];
  const pts = 5;
  for (let i = 0; i < pts; i++) {
    const a1 = (i * 2 * TAU) / pts - t * 0.4, a2 = ((i + 1) * 2 * TAU) / pts - t * 0.4;
    star.push(`${i === 0 ? 'M' : 'L'}${f2(Math.cos(a1) * r * 0.7)} ${f2(Math.sin(a1) * r * 0.7)}`);
    void a2;
  }
  return (
    <g key={key} transform={tf} opacity={a} fill="none">
      <circle r={r} stroke={col} strokeWidth="2.2" filter={blur(c, 1)} opacity="0.7" />
      <circle r={r} stroke={col} strokeWidth="1.1" />
      <circle r={r * 0.94} stroke={col} strokeWidth="0.6" strokeDasharray="3 2.2" opacity="0.8" />
      <circle r={r * 0.72} stroke={col} strokeWidth="0.9" />
      {marks}
      {o.inner !== false && <path d={star.join('') + 'Z'} stroke={col} strokeWidth="0.9" />}
      <circle r={r * 0.96} fill={col} opacity="0.08" stroke="none" />
    </g>
  );
}

export function shockRing(c: DrawCtx, key: string, cx: number, cy: number, r: number, col: string, op: number, sq = 0.26, w = 2.5): ReactNode {
  return (
    <g key={key} transform={`translate(${f2(cx)} ${f2(cy)}) scale(1 ${sq})`} fill="none" opacity={op}>
      <circle r={r} stroke={col} strokeWidth={w * 2.4} opacity="0.35" filter={blur(c, 1)} />
      <circle r={r} stroke={col} strokeWidth={w} />
    </g>
  );
}

/** Curved slash crescent (spear arcs, claw swipes). */
export function crescent(c: DrawCtx, key: string, cx: number, cy: number, r: number, a0: number, a1: number, thick: number, col: string, core: string, op = 1): ReactNode {
  const pts: Pt[] = [], pts2: Pt[] = [];
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const a = lerp(a0, a1, u);
    const th = Math.sin(u * Math.PI) * thick;
    pts.push(P(cx + Math.cos(a) * (r + th * 0.5), cy + Math.sin(a) * (r + th * 0.5)));
    pts2.push(P(cx + Math.cos(a) * (r - th * 0.5), cy + Math.sin(a) * (r - th * 0.5)));
  }
  const d = poly([...pts, ...pts2.reverse()]);
  return (
    <g key={key} opacity={op}>
      <path d={d} fill={col} opacity="0.5" filter={blur(c, 3)} />
      <path d={d} fill={col} />
      <path d={poly([...pts.map((p, i) => P(lerp(p.x, cx + Math.cos(lerp(a0, a1, i / N)) * r, 0.5), lerp(p.y, cy + Math.sin(lerp(a0, a1, i / N)) * r, 0.5)))].concat([...pts2].reverse().map((p) => P(p.x, p.y))))} fill={core} opacity="0.85" />
    </g>
  );
}

/** Deterministic particle emitter. */
export function emitter(key: string, o: { seed: number; n: number; t: number; life: number; origin: (i: number, r: number) => Pt; vel: (i: number, r: number) => Pt; g?: number; size: number | ((u: number, r: number) => number); col: string | ((i: number, u: number) => string); shape?: 'circle' | 'spark'; start?: (i: number) => number }): ReactNode {
  const out: ReactNode[] = [];
  for (let i = 0; i < o.n; i++) {
    const r = h2(o.seed, i);
    const t0 = o.start ? o.start(i) : (i / o.n) * o.life * 0.9;
    const age = o.t - t0;
    const lt = o.life * (0.7 + 0.6 * h2(o.seed + 1, i));
    if (age < 0 || age > lt) continue;
    const u = age / lt;
    const org = o.origin(i, r), v = o.vel(i, r);
    const x = org.x + v.x * age, y = org.y + v.y * age + 0.5 * (o.g ?? 0) * age * age;
    const sz = typeof o.size === 'number' ? o.size : o.size(u, r);
    const col = typeof o.col === 'string' ? o.col : o.col(i, u);
    const op = (1 - u) * (u < 0.1 ? u / 0.1 : 1);
    if (o.shape === 'spark') {
      const vx = v.x, vy = v.y + (o.g ?? 0) * age;
      const L = Math.hypot(vx, vy) || 1;
      out.push(<path key={i} d={`M${f2(x)} ${f2(y)}l${f2((-vx / L) * sz * 3)} ${f2((-vy / L) * sz * 3)}`} stroke={col} strokeWidth={sz * 0.6} strokeLinecap="round" opacity={op} />);
    } else out.push(<circle key={i} cx={f2(x)} cy={f2(y)} r={f2(sz * (1 - u * 0.5))} fill={col} opacity={op} />);
  }
  return <g key={key}>{out}</g>;
}

/** Soft mist cloud blobs around a centre. */
export function mistCloud(c: DrawCtx, key: string, cx: number, cy: number, w: number, h: number, t: number, col: string, amt: number, seed = 3): ReactNode {
  const out: ReactNode[] = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = h2(seed, i) * TAU + t * (0.4 + h2(seed + 1, i) * 0.6) * (i % 2 ? 1 : -1);
    const rr = 0.25 + h2(seed + 2, i) * 0.75;
    out.push(<ellipse key={i} cx={f2(cx + Math.cos(a) * w * rr)} cy={f2(cy + Math.sin(a * 1.3) * h * rr)} rx={f2(w * (0.18 + 0.2 * h2(seed + 3, i)))} ry={f2(h * (0.2 + 0.25 * h2(seed + 4, i)))} fill={col} opacity={f2(amt * (0.16 + 0.2 * h2(seed + 5, i)))} />);
  }
  return <g key={key} filter={blur(c, 8)}>{out}</g>;
}

/** Streams of motes flowing from a source region towards a sink (life-energy, wisps). */
export function wispStream(c: DrawCtx, key: string, from: Pt, to: Pt, t: number, n: number, col: string, core: string, arc = 18, seed = 5, spread = 14): ReactNode {
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const per = 1.1 + h2(seed, i) * 0.6;
    const u = (((t + h2(seed + 1, i) * per) / per) % 1 + 1) % 1;
    const e = u * u * (3 - 2 * u);
    const sx = from.x + (h2(seed + 2, i) - 0.5) * spread * 2, sy = from.y + (h2(seed + 3, i) - 0.5) * spread;
    const x = lerp(sx, to.x, e) + Math.sin(u * Math.PI * 2 + i) * arc * (1 - e) * 0.4;
    const y = lerp(sy, to.y, e) - Math.sin(e * Math.PI) * arc;
    const tail = 0.07;
    const e2 = Math.max(0, u - tail);
    const e3 = e2 * e2 * (3 - 2 * e2);
    const x2 = lerp(sx, to.x, e3) + Math.sin(e2 * Math.PI * 2 + i) * arc * (1 - e3) * 0.4, y2 = lerp(sy, to.y, e3) - Math.sin(e3 * Math.PI) * arc;
    const op = sstep(u / 0.12) * (1 - sstep((u - 0.85) / 0.15));
    out.push(<g key={i} opacity={f2(op)}><path d={`M${f2(x2)} ${f2(y2)}L${f2(x)} ${f2(y)}`} stroke={col} strokeWidth="2.6" strokeLinecap="round" opacity="0.5" /><circle cx={f2(x)} cy={f2(y)} r={f2(1.5 + h2(seed + 4, i) * 1.2)} fill={core} /></g>);
  }
  return <g key={key}><g filter={blur(c, 1)}>{out}</g></g>;
}

export const lerpPt = (a: Pt, b: Pt, t: number): Pt => P(lerp(a.x, b.x, t), lerp(a.y, b.y, t));
export { clamp, closed };
