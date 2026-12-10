import React, { type ReactNode } from 'react';
import { add, clamp, f2, lerp, rot, sstep, type Pt, type V3 } from '../core/math';
import type { DrawCtx } from '../core/types';
import { P2, S, closed, open, shd, hil, soft } from './paint';
import type { Surf } from './body';

export interface EyeStyle {
  w: number; h: number; tilt: number; iris: string; iris2: string; sclera: string; lid: string; lash: number;
  shadow?: string; shadowH?: number; pupil: 'round' | 'slit' | 'none'; irisR: number; glow?: string; flick?: number; lower?: string;
}
export interface FaceStyle {
  skin: string; skinShade?: string; line: string; eye: EyeStyle; eyeY: number; eyeLon: number;
  brow: { col: string; th: number; len: number; dy: number };
  nose: number; mouth: { y: number; w: number; lip: string; line: string; lipFull?: number };
  hairline: (lon: number) => number; hair: string; hairShade?: string; hairCut: number; hairG: number; hairGy?: number;
  ear: number; earPoint: number; lonMax?: number; cheek?: string;
  marks?: (t: HeadTools) => ReactNode;
}

export interface HeadTools {
  c: DrawCtx; R: number; th: number; surf: (y: number, lon: number, g?: number, gy?: number) => Surf;
  outline: (y0: number, y1: number, g?: number, gy?: number, n?: number) => { L: Pt[]; R: Pt[]; d: string };
  center: Pt; up: Pt; roll: number;
}

function prof(P: any, y: number) {
  const H = P.head;
  const yy = clamp(y, -1, 1);
  let w: number, b: number;
  if (yy > -0.12) { const e = Math.sqrt(Math.max(0, 1 - Math.pow((yy + 0.12) / 1.12, 2))); w = e; b = e; }
  else {
    const t = sstep((yy + 1) / 0.88);
    const chinW = 0.12 + 0.35 * H.jaw;
    w = lerp(chinW, 1, Math.pow(t, 0.85)); b = lerp(0.42, 1, Math.pow(t, 0.8));
  }
  const cz = H.chin * Math.pow(clamp(-yy - 0.0, 0, 1), 1.4) * 0.5;
  return { w, b, cz };
}

export function headTools(c: DrawCtx): HeadTools {
  const { rig } = c;
  const P = rig.P;
  const R = P.headR;
  const hc = rig.j.head.p;
  const th = rig.yaw + rig.yawHead;
  const surf = (y: number, lon: number, g = 1, gy = g): Surf => {
    const q = prof(P, y);
    const local: V3 = [P.head.ax * R * q.w * g * Math.sin(lon), y * P.head.ay * R * gy, P.head.az * R * (q.b * Math.cos(lon) * g + q.cz)];
    const p = add(hc, rig.fr.head(local));
    const J = rig.proj(p);
    const nz = Math.cos(th + lon);
    return { ...J, nz, vis: nz > 0.03 };
  };
  const outline = (y0: number, y1: number, g = 1, gy = g, n = 9) => {
    const L: Pt[] = [], Rr: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const y = lerp(y0, y1, i / n);
      const q = prof(P, y);
      const cl = rig.proj(add(hc, rig.fr.head([0, y * P.head.ay * R * gy, P.head.az * R * q.cz * g])));
      const w = Math.hypot(P.head.ax * R * q.w * g * Math.cos(th), P.head.az * R * q.b * g * Math.sin(th));
      L.push(P2(cl.x - w, cl.y)); Rr.push(P2(cl.x + w, cl.y));
    }
    return { L, R: Rr, d: closed([...L, ...[...Rr].reverse()], 1) };
  };
  const cj = rig.j.head;
  const upv = rig.proj(add(hc, rig.fr.head([0, 10, 0])));
  return { c, R, th, surf, outline, center: P2(cj.x, cj.y), up: P2(upv.x - cj.x, upv.y - cj.y), roll: Math.atan2(upv.x - cj.x, -(upv.y - cj.y)) };
}

function eyeNode(t: HeadTools, fs: FaceStyle, side: 1 | -1, key: string): ReactNode {
  const { c, R } = t;
  const E = fs.eye;
  const F = c.face;
  const lon = side * fs.eyeLon;
  const s = t.surf(fs.eyeY, lon);
  const ca = Math.cos(t.th + lon);
  if (ca < 0.12) return null;
  const w = E.w * R, hmax = E.h * R;
  const o = clamp(F.open * c.blink, 0, 1.25);
  const hu = hmax * o;
  const rollDeg = (t.roll * 180) / Math.PI;
  const inner = { x: -w / 2, y: w * 0.04 }, outer = { x: w / 2, y: -E.tilt * w };
  const lidIn = -F.lid * hmax * 0.75; // angry (negative) pushes the inner corner of the upper lid down
  const upC = { x: w * 0.08, y: -hu * 1.75 + (-F.lid) * hmax * 0.4 };
  const loC = { x: w * 0.04, y: hmax * (0.5 - F.squint * 0.35) + hu * 0.05 };
  const iIn = { x: inner.x, y: inner.y + lidIn };
  const upper = `M${f2(iIn.x)} ${f2(iIn.y)}Q${f2(upC.x)} ${f2(upC.y)} ${f2(outer.x)} ${f2(outer.y)}`;
  const lower = `Q${f2(loC.x)} ${f2(loC.y + Math.max(0, 1 - o) * -hmax * 0.4)} ${f2(iIn.x)} ${f2(iIn.y)}Z`;
  const eyePath = upper + lower;
  const clipId = c.n();
  const ir = E.irisR * Math.min(hmax * 1.1, w * 0.5) * (0.85 + 0.15 * clamp(o, 0.3, 1));
  const lookX = clamp(F.lookX + Math.sin(t.th * 0 + 0) * 0, -1, 1);
  const ix = w * 0.04 + lookX * w * 0.18, iy = -hu * 0.1 + F.lookY * hmax * 0.3;
  const closedEye = o < 0.12;
  const out: ReactNode[] = [];
  if (E.shadow && !closedEye) {
    out.push(<ellipse key="es" cx={w * 0.05} cy={-hu * 1.35 - (E.shadowH ?? 0.6) * hmax * 0.2} rx={w * 0.7} ry={(E.shadowH ?? 0.6) * hmax + hu * 0.4} fill={E.shadow} opacity="0.4" transform={`rotate(${-E.tilt * 18})`} />);
  }
  if (closedEye) {
    out.push(<path key="cl" d={`M${f2(inner.x)} ${f2(inner.y)}Q${f2(0)} ${f2(hmax * 0.45)} ${f2(outer.x)} ${f2(outer.y)}`} stroke={E.lid} strokeWidth={E.lash} fill="none" strokeLinecap="round" />);
  } else {
    if (E.glow) out.push(soft(c, ix, iy, w * 1.1, w * 0.9, E.glow, 0.4 + F.glow * 0.6, 'gl'));
    out.push(
      <clipPath key="cp" id={clipId}><path d={eyePath} /></clipPath>,
      <path key="sc" d={eyePath} fill={E.sclera} />,
      <g key="ir" clipPath={`url(#${clipId})`}>
        <circle cx={ix} cy={iy} r={ir} fill={E.iris} />
        <ellipse cx={ix} cy={iy + ir * 0.35} rx={ir * 0.92} ry={ir * 0.7} fill={E.iris2} opacity="0.9" />
        {E.pupil === 'round' && <circle cx={ix} cy={iy} r={ir * 0.42 * F.pupil} fill="#0a0410" />}
        {E.pupil === 'slit' && <ellipse cx={ix} cy={iy} rx={ir * 0.16 * F.pupil} ry={ir * 0.9} fill="#0a0410" />}
        <ellipse cx={ix} cy={-hu * 0.9} rx={w * 0.55} ry={hu * 0.55 + 0.3} fill="#000" opacity="0.28" />
        <circle cx={ix - ir * 0.38} cy={iy - ir * 0.42} r={ir * 0.27} fill="#fff" opacity="0.95" />
        <circle cx={ix + ir * 0.34} cy={iy + ir * 0.4} r={ir * 0.13} fill="#fff" opacity="0.7" />
      </g>,
      <path key="up" d={upper} stroke={E.lid} strokeWidth={E.lash} fill="none" strokeLinecap="round" />,
      <path key="fl" d={`M${f2(outer.x)} ${f2(outer.y)}l${f2((E.flick ?? 0.14) * w)} ${f2(-(E.flick ?? 0.14) * w * 0.55)}`} stroke={E.lid} strokeWidth={E.lash * 0.8} strokeLinecap="round" />,
      <path key="lo" d={`M${f2(inner.x * 0.8)} ${f2(inner.y + 0.2)}Q${f2(loC.x)} ${f2(loC.y)} ${f2(outer.x * 0.9)} ${f2(outer.y + 0.2)}`} stroke={E.lower || E.lid} strokeWidth={E.lash * 0.35} fill="none" opacity="0.6" />,
    );
  }
  // brow
  const B = fs.brow;
  const by = -hmax * 1.4 - B.dy * R + F.browY * -R * 0.14;
  const bl = B.len * R;
  const tilt = F.browTilt * R * 0.17;
  const bIn = { x: -bl * 0.42, y: by - tilt + (closedEye ? 0 : 0) }, bOut = { x: bl * 0.58, y: by + tilt * 0.55 - E.tilt * w * 0.5 };
  const bMid = { x: (bIn.x + bOut.x) / 2 + bl * 0.05, y: Math.min(bIn.y, bOut.y) - R * 0.08 - Math.abs(F.browTilt) * R * 0.02 };
  const bpath = `M${f2(bIn.x)} ${f2(bIn.y)}Q${f2(bMid.x)} ${f2(bMid.y)} ${f2(bOut.x)} ${f2(bOut.y)}`;
  out.push(<path key="br" d={bpath} stroke={B.col} strokeWidth={B.th * R * 0.1} fill="none" strokeLinecap="round" />);
  const sx = side * ca;
  return (
    <g key={key} transform={`translate(${f2(s.x)} ${f2(s.y)}) rotate(${f2(rollDeg)}) scale(${f2(sx)} 1)`}>{out}</g>
  );
}

function mouthNode(t: HeadTools, fs: FaceStyle): ReactNode {
  const { c, R } = t;
  const F = c.face;
  const M = fs.mouth;
  const s = t.surf(M.y, 0, 1.01);
  const ca = Math.cos(t.th);
  const mw = M.w * R * F.mouthW * Math.max(0.12, Math.abs(ca));
  const rollDeg = (t.roll * 180) / Math.PI;
  const sm = F.smile;
  const cy = 0;
  const cornerY = -sm * R * 0.1;
  const openH = F.mouth * R * 0.34;
  const out: ReactNode[] = [];
  const off = Math.sin(t.th) * R * 0.03;
  if (F.mouth > 0.04) {
    const top = `M${f2(-mw / 2)} ${f2(cornerY)}Q${f2(0)} ${f2(-R * 0.04 - sm * R * 0.05)} ${f2(mw / 2)} ${f2(cornerY)}`;
    const bot = `Q${f2(0)} ${f2(openH * 1.5 + cornerY * 0.3)} ${f2(-mw / 2)} ${f2(cornerY)}Z`;
    const id = c.n();
    out.push(
      <clipPath key="cp" id={id}><path d={top + bot} /></clipPath>,
      <path key="in" d={top + bot} fill="#3a0a16" />,
      <g key="tt" clipPath={`url(#${id})`}>
        <rect x={-mw / 2} y={cornerY - 1} width={mw} height={Math.min(openH * 0.5, R * 0.1) + 1} fill="#f3ece6" />
        <ellipse cx={0} cy={openH * 1.1 + cornerY} rx={mw * 0.28} ry={openH * 0.5} fill="#b8344a" />
      </g>,
      <path key="ol" d={top + bot} fill="none" stroke={M.line} strokeWidth={R * 0.055} strokeLinejoin="round" />,
    );
  } else {
    out.push(<path key="ln" d={`M${f2(-mw / 2)} ${f2(cornerY)}Q${f2(0)} ${f2(sm * R * 0.1 * -1 + R * 0.03)} ${f2(mw / 2)} ${f2(cornerY)}`} stroke={M.line} strokeWidth={R * 0.065} fill="none" strokeLinecap="round" />);
    if (M.lipFull) out.push(<path key="lp" d={`M${f2(-mw * 0.3)} ${f2(cy + R * 0.03)}Q${f2(0)} ${f2(R * 0.16 * M.lipFull)} ${f2(mw * 0.3)} ${f2(cy + R * 0.03)}`} stroke={M.lip} strokeWidth={R * 0.07} fill="none" strokeLinecap="round" opacity="0.8" />);
  }
  if (F.fang > 0.02) {
    const fl = F.fang * R * 0.2;
    const y0 = cornerY * 0.2 - R * 0.015;
    for (const sd of [-1, 1]) {
      out.push(<path key={'fg' + sd} d={`M${f2(sd * mw * 0.2 - R * 0.035)} ${f2(y0)}L${f2(sd * mw * 0.2)} ${f2(y0 + fl)}L${f2(sd * mw * 0.2 + R * 0.035)} ${f2(y0)}Z`} fill="#fbf7f0" stroke={M.line} strokeWidth={R * 0.02} />);
    }
  }
  return <g transform={`translate(${f2(s.x + off)} ${f2(s.y)}) rotate(${f2(rollDeg)})`}>{out}</g>;
}

function noseNode(t: HeadTools, fs: FaceStyle): ReactNode {
  const { c, R } = t;
  const sn = Math.sin(t.th);
  const bridge = t.surf(0.1, 0, 1.0), tip = t.surf(-0.3, 0, 1 + 0.28 * fs.nose), base = t.surf(-0.42, 0, 1.0);
  const sk = fs.skin;
  const col = fs.line;
  const nodes: ReactNode[] = [];
  const prof = Math.abs(sn);
  if (prof > 0.18) {
    const nl = P2(tip.x, tip.y);
    const d = `M${f2(bridge.x)} ${f2(bridge.y)}Q${f2(lerp(bridge.x, nl.x, 0.75))} ${f2(lerp(bridge.y, nl.y, 0.55))} ${f2(nl.x)} ${f2(nl.y)}Q${f2(lerp(nl.x, base.x, 0.4))} ${f2(nl.y + R * 0.12)} ${f2(base.x)} ${f2(base.y)}`;
    nodes.push(<path key="nf" d={d + 'Z'} fill={sk} opacity={clamp(prof * 1.4, 0, 1)} />);
    nodes.push(<path key="nl" d={d} fill="none" stroke={col} strokeWidth={R * 0.055} strokeLinecap="round" strokeLinejoin="round" opacity={clamp(prof * 1.6, 0, 1)} />);
  }
  const fr = 1 - prof;
  if (fr > 0.1) {
    const sd = Math.sign(c.light.dx || 1);
    nodes.push(<path key="ns" d={`M${f2(base.x - R * 0.1)} ${f2(base.y - R * 0.04)}Q${f2(base.x)} ${f2(base.y + R * 0.05)} ${f2(base.x + R * 0.1)} ${f2(base.y - R * 0.04)}`} stroke={col} strokeWidth={R * 0.04} fill="none" strokeLinecap="round" opacity={fr * 0.7} />);
    nodes.push(<path key="nb" d={`M${f2(bridge.x - sd * R * 0.02)} ${f2(bridge.y)}L${f2(tip.x - sd * R * 0.1)} ${f2(tip.y - R * 0.04)}`} stroke={shd(sk, c.light, 0.6)} strokeWidth={R * 0.07} fill="none" strokeLinecap="round" opacity={fr * 0.5} />);
  }
  return <g>{nodes}</g>;
}

/** Full head: skin, ears, hair cap, face patch, features. Hair-front & headwear callbacks supplied per character. */
export function drawHead(c: DrawCtx, fs: FaceStyle, over?: { behindFace?: (t: HeadTools) => ReactNode; front?: (t: HeadTools) => ReactNode; wear?: (t: HeadTools) => ReactNode }): ReactNode {
  const t = headTools(c);
  const { R, th } = t;
  const skull = t.outline(-1, 1, 1, 1, 10);
  const skinShade = fs.skinShade || shd(fs.skin, c.light, 0.5);
  const nodes: ReactNode[] = [];
  nodes.push(<g key="skin">{S(c, skull.d, fs.skin, { line: fs.line, lw: 1.1, k: R * 0.22, rk: 0.9, shade: skinShade })}</g>);
  // ears
  if (fs.ear > 0) {
    for (const sd of [-1, 1]) {
      const lon = sd * 1.5;
      const ca = Math.cos(th + lon);
      if (ca < -0.15) continue;
      const a = t.surf(0.05, lon, 1.0), b = t.surf(-0.34, lon, 1.0);
      const tipv = t.surf(0.1 + fs.earPoint * 0.3, lon, 1.1 + fs.earPoint * 0.28);
      const out = P2(0, 0);
      void out;
      const ex = lerp(1, 0.55, Math.abs(ca)) * (sd === 1 ? 1 : 1);
      void ex;
      const d = closed([P2(a.x, a.y), P2(tipv.x, tipv.y), P2(lerp(a.x, tipv.x, 0.4) + sd * R * 0.12 * Math.cos(th), lerp(a.y, b.y, 0.3)), P2(b.x, b.y)], 1);
      nodes.push(<g key={'ear' + sd}>{S(c, d, fs.skin, { line: fs.line, lw: 0.8, k: 0.8, shade: skinShade })}</g>);
    }
  }
  if (over?.behindFace) nodes.push(<g key="bf">{over.behindFace(t)}</g>);
  // hair cap
  const cap = t.outline(fs.hairCut, 1, fs.hairG, fs.hairGy ?? fs.hairG, 9);
  nodes.push(<g key="hair">{S(c, cap.d, fs.hair, { line: shd(fs.hair, c.light, 0.85), lw: 1, k: R * 0.28, rk: 1.2, shade: fs.hairShade, hatch: true })}</g>);
  // face patch
  const lonMax = fs.lonMax ?? 1.28;
  const a = Math.max(-lonMax, -Math.PI / 2 - th + 0.03), b = Math.min(lonMax, Math.PI / 2 - th - 0.03);
  if (b - a > 0.08) {
    const top: Pt[] = [], bot: Pt[] = [];
    const N = 12;
    for (let i = 0; i <= N; i++) {
      const lon = lerp(a, b, i / N);
      const p = t.surf(fs.hairline(lon), lon, 1.0);
      top.push(P2(p.x, p.y));
    }
    for (let i = 0; i <= 6; i++) {
      const lon = lerp(b, a, i / 6);
      const p = t.surf(-1.0, lon, 1.0);
      bot.push(P2(p.x, p.y));
    }
    const sidesA = t.surf(-0.1, a, 1.0), sidesB = t.surf(-0.1, b, 1.0);
    const patch = closed([...top, P2(sidesB.x, sidesB.y), ...bot, P2(sidesA.x, sidesA.y)], 0.7);
    const clipId = c.n();
    nodes.push(
      <clipPath key="pc" id={clipId}><path d={skull.d} /></clipPath>,
      <g key="patch" clipPath={`url(#${clipId})`}>{S(c, patch, fs.skin, { line: null, k: R * 0.2, rk: 0.8, shade: skinShade })}
        <path d={open(top, 1)} stroke={skinShade} strokeWidth={R * 0.12} fill="none" opacity="0.5" transform="translate(0 1.1)" />
      </g>,
    );
    // cheek tone
    if (fs.cheek || c.face.blush > 0.02) {
      for (const sd of [-1, 1]) {
        const p = t.surf(-0.38, sd * 0.62, 1.0);
        const ca = Math.cos(th + sd * 0.62);
        if (ca > 0.1) nodes.push(soft(c, p.x, p.y, R * 0.3 * ca, R * 0.18, fs.cheek || '#ff6a7a', 0.3 + c.face.blush * 0.5, 'ch' + sd));
      }
    }
    if (fs.marks) nodes.push(<g key="marks">{fs.marks(t)}</g>);
    nodes.push(<g key="face">{noseNode(t, fs)}{eyeNode(t, fs, 1, 'eL')}{eyeNode(t, fs, -1, 'eR')}{mouthNode(t, fs)}</g>);
    if (c.face.sweat > 0.05) {
      const p = t.surf(0.45, 1.0, 1.04);
      nodes.push(<path key="sw" d={`M${f2(p.x)} ${f2(p.y)}q${f2(-R * 0.14)} ${f2(R * 0.26)} 0 ${f2(R * 0.3)}q${f2(R * 0.14)} ${f2(-R * 0.04)} 0 ${f2(-R * 0.3)}Z`} fill="#bfe6ff" stroke="#6aa5c9" strokeWidth="0.4" opacity={clamp(c.face.sweat, 0, 1)} />);
    }
  }
  if (over?.front) nodes.push(<g key="front">{over.front(t)}</g>);
  if (over?.wear) nodes.push(<g key="wear">{over.wear(t)}</g>);
  return <g>{nodes}</g>;
}

export const rotate2 = (p: Pt, a: number): Pt => P2(p.x * Math.cos(a) - p.y * Math.sin(a), p.x * Math.sin(a) + p.y * Math.cos(a));
export { rot, hil };

/** Lathe: stacked elliptical rings in the head frame (hats, crowns, buns). Quads depth-sorted and cel-lit. */
export function lathe(t: HeadTools, rings: { y: number; rx: number; rz: number; ox?: number; oz?: number }[], base: string, o: { n?: number; line?: string; cap?: string } = {}): ReactNode {
  const { c } = t;
  const rig = c.rig;
  const n = o.n ?? 16;
  const hc = rig.j.head.p;
  const cs = Math.cos(t.th), sn = Math.sin(t.th);
  const pt = (r: (typeof rings)[0], a: number) => rig.proj(add(hc, rig.fr.head([(r.ox ?? 0) + r.rx * Math.cos(a), r.y, (r.oz ?? 0) + r.rz * Math.sin(a)])));
  const quads: { d: number; path: string; fill: string }[] = [];
  const dark = shd(base, c.light, 0.6);
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2;
      const p = [pt(rings[i], a0), pt(rings[i], a1), pt(rings[i + 1], a1), pt(rings[i + 1], a0)];
      const nxs = Math.cos(am) * cs + Math.sin(am) * sn;
      const nd = -Math.cos(am) * sn + Math.sin(am) * cs;
      const lit = nxs * c.light.dx + (i === rings.length - 2 ? 0 : 0);
      const f = clamp(0.5 - 0.62 * lit, 0, 0.9) * c.light.shade;
      const col = lit > 0.55 ? hil(base, 0.12) : mixc(base, dark, f);
      quads.push({ d: nd + (i * 0.001), path: 'M' + p.map((q) => `${f2(q.x)} ${f2(q.y)}`).join('L') + 'Z', fill: col });
    }
  }
  quads.sort((a, b) => a.d - b.d);
  const top = rings[rings.length - 1];
  const capPts = Array.from({ length: n }, (_, k) => { const q = pt(top, (k / n) * Math.PI * 2); return P2(q.x, q.y); });
  return (
    <g>
      {quads.map((q, i) => <path key={i} d={q.path} fill={q.fill} stroke={q.fill} strokeWidth="0.35" strokeLinejoin="round" />)}
      <path d={closed(capPts, 1)} fill={o.cap || hil(base, 0.08)} stroke={o.line || shd(base, c.light, 0.85)} strokeWidth="0.7" />
    </g>
  );
}
import { mix as mixc } from '../core/math';
