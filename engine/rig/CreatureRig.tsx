// Creature rigs share one idea: a lead path driven by data, with the body following the *history* of that path
// (follow-the-leader), then procedural undulation on top. Generic archetypes - NOT registry characters.
import React from 'react';
import { DEG, Vec, hash, lerp, noise1 } from '../core/math';
import { W, H } from '../theme';
import { ribbonPath, smoothLine, f1 } from './draw';

export type PathFn = (t: number) => Vec;
export interface CreaturePalette { body: string; belly: string; glow: string; bone: string; deep: string }
export const serpentPalette: CreaturePalette = { body: '#1d2a22', belly: '#6e7a52', glow: '#ff5a3c', bone: '#e7dcc0', deep: '#0a100c' };
export const wraithPalette: CreaturePalette = { body: '#0b0a14', belly: '#2a1c3c', glow: '#ff3150', bone: '#e9e2d4', deep: '#030208' };

/** Serpentine hunter archetype: ribbon body following its head's path with a travelling wave. */
export const SerpentRig: React.FC<{ head: PathFn; t: number; segs?: number; lag?: number; width?: number; wave?: number; open?: number; pal?: CreaturePalette; flip?: boolean }> = ({
  head, t, segs = 26, lag = 2.2, width = 40, wave = 26, open = 0.3, pal = serpentPalette,
}) => {
  const pts: Vec[] = [];
  const widths: number[] = [];
  const belly: number[] = [];
  for (let i = 0; i < segs; i++) {
    const tt = t - i * lag;
    const p = head(tt);
    const q = head(tt + 1);
    const a = Math.atan2(q.y - p.y, q.x - p.x);
    const k = i / (segs - 1);
    const amp = wave * Math.sin(Math.PI * Math.min(1, k * 1.4)) * (0.35 + k);
    const off = Math.sin(i * 0.62 - t * 0.28) * amp;
    pts.push({ x: p.x - Math.sin(a) * off, y: p.y + Math.cos(a) * off });
    const prof = Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.7)), 0.7) * (1 - k * 0.78) + 0.12;
    widths.push(width * (0.35 + 0.65 * prof));
    belly.push(width * (0.35 + 0.65 * prof) * 0.55);
  }
  const hp = pts[0];
  const hq = head(t + 1);
  const hdir = Math.atan2(hq.y - head(t).y, hq.x - head(t).x) / DEG;
  const hdirSmooth = Math.atan2(pts[0].y - pts[2].y, pts[0].x - pts[2].x) / DEG;
  const ang = lerp(hdir, hdirSmooth, 0.5);
  return (
    <g>
      <path d={ribbonPath(pts, widths.map((w) => w + 4))} fill={pal.deep} />
      <path d={ribbonPath(pts, widths)} fill={pal.body} />
      <path d={ribbonPath(pts, belly)} fill={pal.belly} opacity={0.55} />
      {/* scale bands */}
      {pts.slice(2, -1).map((p, i) => {
        const w = widths[i + 2];
        const nx = pts[i + 3].x - pts[i + 1].x;
        const ny = pts[i + 3].y - pts[i + 1].y;
        const l = Math.hypot(nx, ny) || 1;
        return <path key={i} d={`M${f1(p.x - (ny / l) * w)},${f1(p.y + (nx / l) * w)} L${f1(p.x + (ny / l) * w)},${f1(p.y - (nx / l) * w)}`} stroke={pal.deep} strokeWidth={2.4} opacity={0.65} />;
      })}
      {/* ember veins */}
      <path d={smoothLine(pts)} stroke={pal.glow} strokeWidth={3} fill="none" strokeDasharray="14 30" strokeDashoffset={-t * 2.2} opacity={0.85} />
      {/* dorsal spikes */}
      {pts.slice(1, -2).map((p, i) => {
        if (i % 2) return null;
        const nx = pts[i + 2].x - pts[i].x;
        const ny = pts[i + 2].y - pts[i].y;
        const l = Math.hypot(nx, ny) || 1;
        const w = widths[i + 1];
        const ux = ny / l;
        const uy = -nx / l;
        return <path key={i} d={`M${f1(p.x + ux * w * 0.9 - (nx / l) * 8)},${f1(p.y + uy * w * 0.9 - (ny / l) * 8)} L${f1(p.x + ux * (w + 26))},${f1(p.y + uy * (w + 26))} L${f1(p.x + ux * w * 0.9 + (nx / l) * 8)},${f1(p.y + uy * w * 0.9 + (ny / l) * 8)}Z`} fill={pal.deep} />;
      })}
      {/* head */}
      <g transform={`translate(${f1(hp.x)} ${f1(hp.y)}) rotate(${f1(ang)})`}>
        <path d={`M-10,${-width * 0.55} C${width * 0.8},${-width * 0.8} ${width * 2.1},${-width * 0.35} ${width * 2.6},${-width * 0.1 - open * 6} L${width * 2.3},${-open * 10} L${width * 0.4},${-width * 0.05}Z`} fill={pal.body} stroke={pal.deep} strokeWidth={3} />
        <path d={`M-10,${width * 0.55} C${width * 0.8},${width * 0.7} ${width * 2.0},${width * 0.2 + open * 40} ${width * 2.5},${open * 54 + width * 0.1} L${width * 2.2},${open * 44} L${width * 0.4},${width * 0.05}Z`} fill={pal.body} stroke={pal.deep} strokeWidth={3} />
        <path d={`M${width * 0.4},${-width * 0.05} L${width * 2.3},${-open * 10} L${width * 2.2},${open * 44} Z`} fill="#3a0a10" opacity={open > 0.1 ? 1 : 0} />
        {[0.9, 1.35, 1.8].map((k, i) => (
          <path key={i} d={`M${width * k},${-open * 6 - 2} l5,${18 + open * 18} l5,-${18 + open * 18}Z`} fill={pal.bone} />
        ))}
        <path d={`M${width * 0.2},${-width * 0.6} L${-width * 0.9},${-width * 1.2} L${width * 0.5},${-width * 0.4}Z`} fill={pal.bone} opacity={0.9} />
        <ellipse cx={width * 1.2} cy={-width * 0.32} rx={11} ry={6} fill={pal.glow} transform={`rotate(-14 ${width * 1.2} ${-width * 0.32})`} />
        <circle cx={width * 1.2} cy={-width * 0.32} r={22} fill={pal.glow} opacity={0.3} />
      </g>
    </g>
  );
};

/** Wraith archetype: floating hooded apparition with reaching arms and trailing tatters. */
export const WraithRig: React.FC<{ path: PathFn; t: number; scale?: number; reach?: number; facing?: 1 | -1; pal?: CreaturePalette; alpha?: number }> = ({
  path, t, scale = 1, reach = 0.5, facing = 1, pal = wraithPalette, alpha = 1,
}) => {
  const p = path(t);
  const v = { x: path(t).x - path(t - 3).x, y: path(t).y - path(t - 3).y };
  const bob = Math.sin(t * 0.11) * 14;
  const lean = Math.max(-20, Math.min(30, v.x * 0.9 * facing));
  const tatter = (i: number, n: number): Vec[] =>
    Array.from({ length: 9 }, (_, j) => {
      const tt = t - j * 2.4;
      const a = path(tt);
      const k = j / 8;
      return {
        x: a.x + (i - n / 2) * 34 * (0.55 + k) + Math.sin(tt * 0.2 + i + j * 0.5) * 44 * k,
        y: a.y + 40 + j * 36 + Math.cos(tt * 0.17 + i * 2) * 12 + Math.abs(i - n / 2) * 6 * k,
      };
    });
  const n = 7;
  const armPts = (side: number): Vec[] => {
    const sh = { x: side * 34, y: -150 };
    const r = reach;
    const a1 = (side > 0 ? 40 : 20) - r * 80 + noise1(t * 0.05 + side, 3) * 10;
    const e = { x: sh.x + Math.cos(a1 * DEG) * 90 * facing, y: sh.y + Math.sin(a1 * DEG) * 90 + 30 };
    const a2 = a1 - 30 + Math.sin(t * 0.2 + side) * 14 - r * 40;
    const w = { x: e.x + Math.cos(a2 * DEG) * (110 + r * 70) * facing, y: e.y + Math.sin(a2 * DEG) * (110 + r * 70) + 12 };
    return [sh, e, w];
  };
  return (
    <g transform={`translate(${f1(p.x)} ${f1(p.y + bob)}) scale(${scale})`} opacity={alpha}>
      {/* aura */}
      <ellipse cx={0} cy={-60} rx={220} ry={300} fill={pal.glow} opacity={0.07} />
      {/* tatters in world-follow space (drawn relative) */}
      <g transform={`translate(${-p.x} ${-p.y - bob})`}>
        {Array.from({ length: n }, (_, i) => {
          const pts = tatter(i, n);
          return <path key={i} d={ribbonPath(pts, pts.map((_, j) => Math.max(0.8, (30 - j * 3.6) * (1 - (i % 3) * 0.12))))} fill={i % 2 ? pal.deep : pal.body} opacity={0.96} />;
        })}
      </g>
      {/* body */}
      <g transform={`scale(${facing} 1) rotate(${lean})`}>
        <path d="M-70,150 C-80,20 -60,-110 -22,-180 L26,-180 C62,-110 80,20 74,150Z" fill={pal.body} />
        <path d="M-30,140 C-30,20 -20,-90 0,-170 C24,-90 34,20 34,140Z" fill={pal.belly} opacity={0.5} />
        {/* arms */}
        {[-1, 1].map((s) => {
          const a = armPts(s);
          return (
            <g key={s}>
              <path d={ribbonPath(a, [13, 10, 6])} fill={pal.bone} stroke={pal.deep} strokeWidth={2} opacity={s > 0 ? 1 : 0.85} />
              {[-0.5, -0.15, 0.2, 0.55].map((o, k) => {
                const ang = Math.atan2(a[2].y - a[1].y, a[2].x - a[1].x) + o;
                const len = 56 - Math.abs(o) * 20;
                return <path key={k} d={`M${f1(a[2].x)},${f1(a[2].y)} q${f1(Math.cos(ang) * len * 0.6)},${f1(Math.sin(ang) * len * 0.6 - 10)} ${f1(Math.cos(ang) * len)},${f1(Math.sin(ang) * len)}`} stroke={pal.bone} strokeWidth={4.5} strokeLinecap="round" fill="none" />;
              })}
            </g>
          );
        })}
        {/* hair curtain */}
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${-30 + i * 7},-176 C${-44 + i * 9 + Math.sin(t * 0.15 + i) * 10},-110 ${-36 + i * 8 + Math.cos(t * 0.13 + i) * 14},-60 ${-34 + i * 8 + Math.sin(t * 0.1 + i * 2) * 20},${-10 + hash(i) * 80}`} stroke="#020103" strokeWidth={7} fill="none" strokeLinecap="round" />
        ))}
        {/* mask */}
        <g transform="translate(0 -208)">
          <path d="M-30,-8 C-32,-44 32,-44 30,-8 C30,26 14,56 0,64 C-14,56 -30,26 -30,-8Z" fill={pal.bone} />
          <path d="M-30,-8 C-30,26 -14,56 0,64 C-8,40 -18,10 -18,-20Z" fill="#00000030" />
          <ellipse cx={-12} cy={-4} rx={8} ry={13} fill="#020103" />
          <ellipse cx={12} cy={-4} rx={8} ry={13} fill="#020103" />
          <circle cx={-12} cy={-2} r={3.5} fill={pal.glow} />
          <circle cx={12} cy={-2} r={3.5} fill={pal.glow} />
          <circle cx={-12} cy={-2} r={16} fill={pal.glow} opacity={0.25} />
          <circle cx={12} cy={-2} r={16} fill={pal.glow} opacity={0.25} />
          <path d={`M-14,36 Q0,${44 + reach * 10} 14,36`} stroke="#020103" strokeWidth={3} fill="none" />
          <path d="M0,10 L-3,24 L3,24Z" fill="#00000040" />
        </g>
      </g>
    </g>
  );
};
export const _cw = { W, H };
