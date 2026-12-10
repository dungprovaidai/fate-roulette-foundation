// Deterministic procedural VFX primitives shared by all abilities (frame-driven, seeded, no randomness).
import React from 'react';
import { TAU, V2, V3, clamp, hash, n1, proj } from './core';
import { DrawCtx, boltPath, groundRing, pathOf, tube } from './draw';
import { mat } from './style';

const H = (s: number) => hash(s | 0);

export function Lightning({ a, b, seed, t, color = '#a8e6ff', core = '#ffffff', width = 3, jag = 30, branches = 3, alpha = 1, flick = 2 }: {
  a: V2; b: V2; seed: number; t: number; color?: string; core?: string; width?: number; jag?: number; branches?: number; alpha?: number; flick?: number;
}) {
  const s = seed + Math.floor(t / flick) * 17;
  const main = boltPath(a, b, s, jag, 16, H);
  const parts: string[] = [main];
  const dx = b.x - a.x, dy = b.y - a.y;
  for (let k = 0; k < branches; k++) {
    const f = 0.2 + H(s + k * 7) * 0.6;
    const o = { x: a.x + dx * f, y: a.y + dy * f };
    const ang = Math.atan2(dy, dx) + (H(s + k * 13) - 0.5) * 1.6;
    const l = Math.hypot(dx, dy) * (0.12 + H(s + k * 19) * 0.18);
    parts.push(boltPath(o, { x: o.x + Math.cos(ang) * l, y: o.y + Math.sin(ang) * l }, s + k * 31, jag * 0.5, 7, H));
  }
  const d = parts.join('');
  return (
    <g opacity={alpha} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={color} strokeWidth={width * 6} opacity={0.14} />
      <path d={d} stroke={color} strokeWidth={width * 2.6} opacity={0.45} />
      <path d={d} stroke={core} strokeWidth={width} />
    </g>
  );
}

export interface PartOpts {
  origin: V3; count: number; seed: number; t: number; spawn: number; life: number; speed: number; spread: number; dir?: V3;
  grav?: number; size: number; color: string; color2?: string; drag?: number; streak?: number; a?: number; cone?: number;
}
/** Ballistic particle burst/stream. All state is a pure function of t. */
export function Particles(ctx: DrawCtx, o: PartOpts) {
  const out: React.ReactNode[] = [];
  const dir = o.dir ?? { x: 0, y: 1, z: 0 };
  const dl = Math.hypot(dir.x, dir.y, dir.z) || 1;
  const d = { x: dir.x / dl, y: dir.y / dl, z: dir.z / dl };
  // orthonormal basis around dir
  const ref = Math.abs(d.y) > 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const ux = { x: d.y * ref.z - d.z * ref.y, y: d.z * ref.x - d.x * ref.z, z: d.x * ref.y - d.y * ref.x };
  const ul = Math.hypot(ux.x, ux.y, ux.z) || 1;
  ux.x /= ul; ux.y /= ul; ux.z /= ul;
  const uy = { x: d.y * ux.z - d.z * ux.y, y: d.z * ux.x - d.x * ux.z, z: d.x * ux.y - d.y * ux.x };
  for (let i = 0; i < o.count; i++) {
    const h1 = H(o.seed + i * 3 + 1), h2 = H(o.seed + i * 3 + 2), h3 = H(o.seed + i * 3 + 3);
    const birth = h3 * o.spawn;
    const life = o.life * (0.6 + h2 * 0.8);
    const tau = o.t - birth;
    if (tau < 0 || tau > life) continue;
    const k = tau / life;
    const ang = h1 * TAU;
    const sp = o.speed * (0.45 + h2 * 0.9);
    const spr = Math.sqrt(h3 + 0.05) * o.spread * (o.cone ?? 1);
    const vx = d.x + (ux.x * Math.cos(ang) + uy.x * Math.sin(ang)) * spr;
    const vy = d.y + (ux.y * Math.cos(ang) + uy.y * Math.sin(ang)) * spr;
    const vz = d.z + (ux.z * Math.cos(ang) + uy.z * Math.sin(ang)) * spr;
    const drag = o.drag ?? 0;
    const tt = drag ? (1 - Math.exp(-drag * tau)) / drag : tau;
    const g = o.grav ?? 0;
    const p: V3 = { x: o.origin.x + vx * sp * tt, y: o.origin.y + vy * sp * tt + 0.5 * g * tau * tau, z: o.origin.z + vz * sp * tt };
    const s = proj(p, ctx.view);
    const r = o.size * (1 - k * 0.7) * (0.6 + h1 * 0.7);
    const col = o.color2 && h2 > 0.55 ? o.color2 : o.color;
    const al = (o.a ?? 1) * Math.pow(1 - k, 0.7) * clamp(tau / 2);
    if (o.streak) {
      const pv = { x: p.x - vx * sp * o.streak, y: p.y - (vy * sp + g * tau) * o.streak, z: p.z - vz * sp * o.streak };
      const q = proj(pv, ctx.view);
      out.push(<line key={i} x1={n1(s.x)} y1={n1(s.y)} x2={n1(q.x)} y2={n1(q.y)} stroke={col} strokeWidth={r} strokeLinecap="round" opacity={al} />);
    } else out.push(<circle key={i} cx={n1(s.x)} cy={n1(s.y)} r={n1(r)} fill={col} opacity={al} />);
  }
  return <g>{out}</g>;
}

/** Expanding ground-plane shock ring */
export function Shock(ctx: DrawCtx, o: { center: V3; t: number; dur: number; maxR: number; color: string; width: number; core?: string }) {
  if (o.t < 0 || o.t > o.dur) return null;
  const k = o.t / o.dur;
  const e = 1 - Math.pow(1 - k, 3);
  const d = groundRing(o.center, o.maxR * e, ctx, 56);
  const a = Math.pow(1 - k, 1.3);
  return (
    <g fill="none" opacity={a}>
      <path d={d} stroke={o.color} strokeWidth={o.width * (1.6 - k) * 3} opacity={0.35} />
      <path d={d} stroke={o.core ?? '#fff'} strokeWidth={o.width * (1.2 - k)} />
    </g>
  );
}

/** Rune circle on the ground plane: concentric rings, ticks and angular glyph strokes. */
export function RuneCircle(ctx: DrawCtx, o: { center: V3; r: number; t: number; color: string; alpha?: number; spin?: number; glyphs?: number; width?: number }) {
  const w = o.width ?? o.r * 0.012;
  const pts = (rr: number, a0: number, a1: number, n = 24) => {
    const q: V2[] = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      q.push(proj({ x: o.center.x + Math.cos(a) * rr, y: o.center.y, z: o.center.z + Math.sin(a) * rr }, ctx.view));
    }
    return q;
  };
  const spin = (o.spin ?? 0.02) * o.t;
  const g = o.glyphs ?? 12;
  let glyphs = '';
  for (let i = 0; i < g; i++) {
    const a = spin + (i / g) * TAU;
    const h = H(i * 91 + 5);
    const r0 = o.r * 0.7, r1 = o.r * 0.9;
    const mid = a + 0.05;
    const p0 = pts(r0, a, a)[0], p1 = pts(r1, mid, mid)[0], p2 = pts(r0 + (r1 - r0) * (0.3 + h * 0.4), a + 0.12, a + 0.12)[0], p3 = pts(r1, a + 0.14, a + 0.14)[0];
    glyphs += pathOf([p0, p1]) + pathOf([p2, p3]) + (h > 0.5 ? pathOf([p1, p3]) : '');
  }
  return (
    <g fill="none" stroke={o.color} strokeLinecap="round" opacity={o.alpha ?? 1}>
      <path d={pathOf(pts(o.r, 0, TAU, 64), true)} strokeWidth={w * 1.6} />
      <path d={pathOf(pts(o.r * 0.94, spin, spin + TAU, 64), true)} strokeWidth={w * 0.6} strokeDasharray={`${w * 6} ${w * 4}`} />
      <path d={pathOf(pts(o.r * 0.62, 0, TAU, 48), true)} strokeWidth={w} opacity={0.8} />
      <path d={glyphs} strokeWidth={w * 0.9} />
    </g>
  );
}

/** Tapered spectral ribbon along 3D points (wisps, trails, soul streams). */
export function Ribbon(ctx: DrawCtx, pts: V3[], w0: number, color: string, alpha = 1, w1 = 0) {
  const S = pts.map((p) => proj(p, ctx.view));
  const n = S.length;
  const L: V2[] = [], R: V2[] = [];
  for (let i = 0; i < n; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)];
    let dx = b.x - a.x, dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    const w = (w0 + (w1 - w0) * (i / (n - 1))) * 0.5;
    L.push({ x: S[i].x - dy * w, y: S[i].y + dx * w });
    R.push({ x: S[i].x + dy * w, y: S[i].y - dx * w });
  }
  return <path d={pathOf([...L, ...R.reverse()], true)} fill={color} opacity={alpha} />;
}

export const flash = (t: number, at: number, dur: number) => clamp(1 - Math.abs(t - at) / dur);
export const env = (t: number, a: number, b: number, c: number, d: number) => clamp((t - a) / Math.max(1, b - a)) * clamp(1 - (t - c) / Math.max(1, d - c));

const PROXY = mat('proxy', '#8fa8c8', { shade: '#4c5f86', light: '#cfe2ff', outline: '#243050' });
/** Spectral stand-in target (human-scale mannequin) used only for ability demonstrations. */
export function TargetProxy(ctx: DrawCtx, pos: V3, h: number, o: { alpha?: number; tilt?: number; tint?: string } = {}) {
  const lt = (o.tilt ?? 0) * Math.PI / 180;
  const at = (x: number, y: number, z: number): V3 => ({ x: pos.x + x * h + Math.sin(lt) * y * h, y: pos.y + y * h * Math.cos(lt), z: pos.z + z * h });
  const T = (pts: V3[], r: number[]) => tube(pts, r.map((q) => q * h), PROXY, ctx, { ow: h * 0.004, rimOn: false });
  const parts = [
    T([at(0, 0.5, 0.045), at(0, 0.27, 0.05), at(0, 0.03, 0.05)], [0.045, 0.036, 0.03]),
    T([at(0, 0.5, -0.045), at(0, 0.27, -0.05), at(0, 0.03, -0.05)], [0.045, 0.036, 0.03]),
    T([at(0, 0.53, 0), at(0, 0.72, 0)], [0.085, 0.1]),
    T([at(0, 0.7, 0.1), at(0, 0.56, 0.12), at(0.02, 0.44, 0.1)], [0.032, 0.028, 0.024]),
    T([at(0, 0.7, -0.1), at(0, 0.56, -0.12), at(0.02, 0.44, -0.1)], [0.032, 0.028, 0.024]),
    T([at(0, 0.72, 0), at(0, 0.78, 0)], [0.04, 0.04]),
    T([at(0, 0.86, 0), at(0.005, 0.9, 0)], [0.066, 0.066]),
  ];
  return <g opacity={o.alpha ?? 0.4}>{parts.sort((a, b) => a.d - b.d).map((q, i) => <g key={i}>{q.el}</g>)}</g>;
}
