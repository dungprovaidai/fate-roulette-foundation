import React, { type ReactNode } from 'react';
import { add, clamp, f2, lerp, mix, rot, sstep, type Pt, type V3 } from '../core/math';
import type { DrawCtx, J, Layer, Proportions, Rig } from '../core/types';
import { sample } from '../motion/secondary';
import { P2, S, capsule, closed, open, poly, shd } from './paint';

// ------------------------------------------------------------------ torso ---
export function sect(P: Proportions, t: number): [number, number] {
  const tb: [number, number, number][] = [
    [-0.02, P.hip[0] * 0.92, P.hip[1] * 0.9], [0.0, P.hip[0], P.hip[1]], [0.2, lerp(P.hip[0], P.waist[0], 0.6), lerp(P.hip[1], P.waist[1], 0.6)],
    [0.45, P.waist[0], P.waist[1]], [0.72, P.chest[0], P.chest[1]],
    [0.9, P.shoulderW * 0.9, P.chest[1] * 0.86], [1.0, P.shoulderW * 0.5, P.chest[1] * 0.66], [1.06, P.shoulderW * 0.3, P.chest[1] * 0.5],
  ];
  for (let i = 1; i < tb.length; i++) {
    if (t <= tb[i][0]) {
      const u = sstep((t - tb[i - 1][0]) / (tb[i][0] - tb[i - 1][0]));
      return [lerp(tb[i - 1][1], tb[i][1], u), lerp(tb[i - 1][2], tb[i][2], u)];
    }
  }
  return [tb[tb.length - 1][1], tb[tb.length - 1][2]];
}

export function levelFrame(rig: Rig, t: number): { c: V3; yaw: number } {
  const { P, pose, j } = rig;
  const w = clamp(t / 0.75, 0, 1);
  const yaw = rig.yawPelvis + pose.chestYaw * sstep(w);
  if (t <= 0.45) return { c: add(j.pelvis.p, rig.fr.lower([0, P.torso * t, 0])), yaw };
  return { c: add(j.waist.p, rig.fr.chest([0, P.torso * (t - 0.45), 0])), yaw };
}

export interface TorsoOpts { shift?: (t: number) => Pt; t0?: number; t1?: number; n?: number; ga?: number; gb?: number; add?: number; wf?: (t: number) => number }
export function torso(rig: Rig, o: TorsoOpts = {}) {
  const n = o.n ?? 10, t0 = o.t0 ?? 0, t1 = o.t1 ?? 1;
  const L: Pt[] = [], R: Pt[] = [], C: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = lerp(t0, t1, i / n);
    const fr = levelFrame(rig, t);
    let [a, b] = sect(rig.P, t);
    const extra = (o.add ?? 0) + (o.wf ? o.wf(t) : 0);
    a = a * (o.ga ?? 1) + extra; b = b * (o.gb ?? o.ga ?? 1) + extra;
    const th = rig.yaw + fr.yaw;
    const w = Math.hypot(a * Math.cos(th), b * Math.sin(th));
    const c = rig.proj(fr.c);
    const sh = o.shift ? o.shift(t) : { x: 0, y: 0 };
    L.push(P2(c.x - w + sh.x, c.y + sh.y)); R.push(P2(c.x + w + sh.x, c.y + sh.y)); C.push(P2(c.x + sh.x, c.y + sh.y));
  }
  const d = closed([...L, ...[...R].reverse()], 1);
  return { L, R, C, d };
}

export type Surf = J & { nz: number; vis: boolean };
/** point on the torso surface at level t (0 pelvis .. 1 neck) and longitude lon (0 = front, +left) */
export function surf(rig: Rig, t: number, lon: number, g = 1, gb = g, lift = 0): Surf {
  const fr = levelFrame(rig, t);
  const [a, b] = sect(rig.P, t);
  const local: V3 = [a * g * Math.sin(lon), lift, b * gb * Math.cos(lon)];
  const p = add(fr.c, rot(local, fr.yaw));
  const J0 = rig.proj(p);
  const nz = Math.cos(rig.yaw + fr.yaw + lon);
  return { ...J0, nz, vis: nz > 0.03 };
}
/** Polyline around the torso at level t across the visible (or given) arc. */
export function ring(rig: Rig, t: number, o: { from?: number; to?: number; n?: number; g?: number; gb?: number; lift?: number; side?: 'front' | 'back' | 'vis' } = {}): Surf[] {
  const n = o.n ?? 10;
  const fr = levelFrame(rig, t);
  const th = rig.yaw + fr.yaw;
  let a0 = o.from, a1 = o.to;
  if (a0 === undefined || a1 === undefined) {
    const lo = -Math.PI / 2 - th, hi = Math.PI / 2 - th; // visible arc around lon = -th
    let base = -th;
    if (o.side === 'back') base = -th + Math.PI;
    a0 = base - Math.PI / 2; a1 = base + Math.PI / 2;
    if (o.side === 'front' || !o.side) { a0 = Math.max(lo, -Math.PI / 2); a1 = Math.min(hi, Math.PI / 2); }
    // normalise for wrap
    if (a1 < a0) { a0 = a1 = 0; }
  }
  const out: Surf[] = [];
  for (let i = 0; i <= n; i++) out.push(surf(rig, t, lerp(a0, a1, i / n), o.g ?? 1, o.gb ?? o.g ?? 1, o.lift ?? 0));
  return out;
}

// ------------------------------------------------------------------ hands ---
export interface HandStyle { skin: string; glove?: string; line?: string; nails?: number; nailCol?: string; fat?: number }
export function hand(c: DrawCtx, n: 'L' | 'R', st: HandStyle): ReactNode {
  const { rig } = c;
  const w = rig.j['wrist' + n], t = rig.j['tip' + n];
  let dx = t.x - w.x, dy = t.y - w.y;
  let Lh = Math.hypot(dx, dy);
  if (Lh < 0.3) { dx = 0; dy = 1; Lh = 1; }
  const full = rig.P.hand;
  const dd = P2(dx / Lh, dy / Lh);
  const eff = Math.max(Lh, full * 0.55);
  const grip = clamp(n === 'R' ? rig.pose.rgrip : rig.pose.lgrip, 0, 1);
  const fat = st.fat ?? 1;
  const col = st.glove || st.skin;
  const line = st.line || shd(col, c.light, 0.85);
  const pr = full * 0.21 * fat;
  const palmEnd = P2(w.x + dd.x * eff * 0.55, w.y + dd.y * eff * 0.55);
  const perp0 = P2(-dd.y, dd.x);
  const ps = Math.sin(rig.yaw) >= 0 ? 1 : -1;
  const q = Math.abs(perp0.x) < 0.2 ? (perp0.y >= 0 ? 1 : -1) * (ps) : perp0.x * ps >= 0 ? 1 : -1;
  const perp = P2(perp0.x * q, perp0.y * q); // curl side
  const rotTo = (a: number) => P2(dd.x * Math.cos(a) + perp.x * Math.sin(a), dd.y * Math.cos(a) + perp.y * Math.sin(a));
  const parts: ReactNode[] = [];
  const thB = P2(w.x + dd.x * eff * 0.15 - perp.x * pr * 0.4, w.y + dd.y * eff * 0.15 - perp.y * pr * 0.4);
  const td = rotTo(-0.55 + grip * 1.5);
  const tm = P2(thB.x + td.x * full * 0.3, thB.y + td.y * full * 0.3);
  parts.push(<g key="th">{S(c, capsule(thB, tm, pr * 0.52, pr * 0.42), col, { line, lw: 0.45, noShade: true })}</g>);
  [-1.2, -0.4, 0.4, 1.2].forEach((fi, i) => {
    const b = P2(palmEnd.x + perp.x * fi * pr * 0.42, palmEnd.y + perp.y * fi * pr * 0.42);
    const l1 = full * (0.3 - 0.02 * Math.abs(fi)), l2 = full * 0.23;
    const d1 = rotTo(grip * 1.15 + fi * 0.02), d2 = rotTo(grip * 2.05 + 0.08);
    const m = P2(b.x + d1.x * l1, b.y + d1.y * l1);
    const e = P2(m.x + d2.x * l2, m.y + d2.y * l2);
    const r = pr * 0.4;
    parts.push(
      <g key={'f' + i}>
        {S(c, capsule(b, m, r, r * 0.9), col, { line, lw: 0.45, noShade: true })}
        {S(c, capsule(m, e, r * 0.9, r * 0.72), col, { line, lw: 0.45, noShade: true })}
        {st.nails ? <path d={`M${f2(e.x)} ${f2(e.y)}L${f2(e.x + d2.x * st.nails)} ${f2(e.y + d2.y * st.nails)}`} stroke={st.nailCol || '#c9bda8'} strokeWidth={r * 0.7} strokeLinecap="round" /> : null}
      </g>,
    );
  });
  return <g>{S(c, capsule(w, palmEnd, pr * 1.0, pr * 1.15, 0.2), col, { line, lw: 0.6, k: 1, rk: 0.5 })}{parts}</g>;
}

// ------------------------------------------------------------------- arms ---
export interface ArmStyle {
  skin: string; sleeve: string; cuff?: string; glove?: string; line?: string; sleeveTo: number; r: number;
  wide?: number; droop?: number; trim?: string; nails?: number; bracer?: string; pad?: string; upperSleeve?: string; fat?: number;
  handLine?: string; cuffW?: number; lagK?: number;
}
export function arm(c: DrawCtx, n: 'L' | 'R', st: ArmStyle, extraAbove?: ReactNode): Layer {
  const { rig } = c;
  const P = rig.P;
  const sh = rig.j['shoulder' + n], el = rig.j['elbow' + n], wr = rig.j['wrist' + n];
  const line = st.line || shd(st.sleeve, c.light, 0.85);
  const ru = P.rad.ua, rf = P.rad.fa;
  const nodes: ReactNode[] = [];
  const upCol = st.upperSleeve || st.sleeve;
  nodes.push(<g key="ua">{S(c, capsule(sh, el, ru[0] * st.r * 1.08, ru[1] * st.r, 0.7), upCol, { line, lw: 1, k: 2 })}</g>);
  if (st.pad) nodes.push(<g key="pad">{S(c, capsule(P2(sh.x, sh.y - 0.5), P2(lerp(sh.x, el.x, 0.35), lerp(sh.y, el.y, 0.35)), ru[0] * st.r * 1.3, ru[0] * st.r * 1.15), st.pad, { line, lw: 1, k: 2 })}</g>);
  const end = P2(lerp(el.x, wr.x, st.sleeveTo), lerp(el.y, wr.y, st.sleeveTo));
  nodes.push(<g key="fa">{S(c, capsule(el, wr, rf[0], rf[1], 0.5), st.glove ? st.glove : st.skin, { line: st.handLine || line, lw: 0.9, k: 1.6 })}</g>);
  if (st.sleeveTo > 0.05) nodes.push(<g key="fs">{S(c, capsule(el, end, rf[0] * st.r * 1.1, rf[1] * st.r * (st.wide ? 1.25 : 1.12), 0.5), st.sleeve, { line, lw: 1, k: 1.8 })}</g>);
  if (st.wide) {
    const dx = wr.x - el.x, dy = wr.y - el.y, L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const w = st.wide;
    const lag = (() => { const a = sample(c.hist, 0.5, (r) => r.j['wrist' + n]); const b = rig.j['wrist' + n]; return P2((a.x - b.x) * (st.lagK ?? 0.7), (a.y - b.y) * (st.lagK ?? 0.5)); })();
    const tail = P2(end.x + lag.x * 0.8 + Math.sin(c.t * 3 + (n === 'L' ? 1 : 0)) * 1.0, end.y + (st.droop ?? 0) + lag.y * 0.6);
    const cloth = closed([
      P2(el.x + nx * rf[0] * 1.2, el.y + ny * rf[0] * 1.2), P2(lerp(el.x, end.x, 0.6) + nx * w * 0.75, lerp(el.y, end.y, 0.6) + ny * w * 0.75),
      P2(end.x + nx * w, end.y + ny * w), P2(tail.x + nx * w * 0.2, tail.y + ny * w * 0.2), P2(tail.x - nx * w * 0.5, tail.y - ny * w * 0.5),
      P2(end.x - nx * w, end.y - ny * w), P2(lerp(el.x, end.x, 0.6) - nx * w * 0.7, lerp(el.y, end.y, 0.6) - ny * w * 0.7), P2(el.x - nx * rf[0] * 1.2, el.y - ny * rf[0] * 1.2),
    ], 0.9);
    nodes.push(<g key="wide">{S(c, cloth, st.sleeve, { line, lw: 1, k: 2.4, hatch: true })}
      {st.trim ? <path d={open([P2(end.x + nx * w, end.y + ny * w), P2(tail.x + nx * w * 0.2, tail.y + ny * w * 0.2), P2(tail.x - nx * w * 0.5, tail.y - ny * w * 0.5), P2(end.x - nx * w, end.y - ny * w)], 1)} fill="none" stroke={st.trim} strokeWidth="1.8" strokeLinecap="round" /> : null}</g>);
  } else if (st.cuff) {
    const a = P2(lerp(el.x, wr.x, Math.max(0, st.sleeveTo - 0.2)), lerp(el.y, wr.y, Math.max(0, st.sleeveTo - 0.2)));
    nodes.push(<g key="cuff">{S(c, capsule(a, end, rf[1] * st.r * 1.18, rf[1] * st.r * 1.2, 0), st.cuff, { line, lw: 0.9, k: 1 })}</g>);
  }
  if (st.bracer) {
    const a = P2(lerp(el.x, wr.x, 0.5), lerp(el.y, wr.y, 0.5)), b = P2(lerp(el.x, wr.x, 0.95), lerp(el.y, wr.y, 0.95));
    nodes.push(<g key="br">{S(c, capsule(a, b, rf[1] * 1.15, rf[1] * 1.1, 0), st.bracer, { line, lw: 0.8, k: 1 })}</g>);
  }
  nodes.push(<g key="hand">{hand(c, n, { skin: st.skin, glove: st.glove, nails: st.nails, line: st.handLine, fat: st.fat })}</g>);
  if (extraAbove) nodes.push(<g key="x">{extraAbove}</g>);
  const bias = n === 'L' && rig.pose.ltw > 0.5 ? 6 : 3;
  return { z: (sh.d + wr.d) / 2 + bias, node: <g>{nodes}</g>, key: 'arm' + n };
}

// ------------------------------------------------------------------- legs ---
export interface LegStyle {
  skin: string; thigh: string; shin: string; boot: string; bootH: number; r: number; line?: string; trim?: string;
  sole?: string; footR?: number; toeUp?: number; bootTop?: string; flare?: number; knee?: string; cap?: string;
}
export function leg(c: DrawCtx, n: 'L' | 'R', st: LegStyle, extra?: ReactNode): Layer {
  const { rig } = c;
  const P = rig.P;
  const hip = rig.j['hip' + n], kn = rig.j['knee' + n], an = rig.j['ankle' + n];
  const heel = rig.j['heel' + n], toe = rig.j['toe' + n];
  const line = st.line || shd(st.thigh, c.light, 0.85);
  const rt = P.rad.th, rs = P.rad.sh;
  const nodes: ReactNode[] = [];
  nodes.push(<g key="th">{S(c, capsule(hip, kn, rt[0] * st.r, rt[1] * st.r, 0.7), st.thigh, { line, lw: 1, k: 2.4 })}</g>);
  nodes.push(<g key="sh">{S(c, capsule(kn, an, rs[0] * st.r, rs[1] * st.r, 0.4), st.shin, { line, lw: 1, k: 2 })}</g>);
  if (st.knee) nodes.push(<g key="kn">{S(c, capsule(kn, P2(kn.x + 0.01, kn.y + 0.01), rs[0] * st.r * 1.15, rs[0] * st.r * 1.15), st.knee, { line, lw: 0.8, k: 1 })}</g>);
  if (st.bootH > 0) {
    const top = P2(lerp(kn.x, an.x, 1 - st.bootH), lerp(kn.y, an.y, 1 - st.bootH));
    const rTop = lerp(rs[0], rs[1], 1 - st.bootH) * st.r * (1.06 + (st.flare ?? 0));
    nodes.push(<g key="bt">{S(c, capsule(top, an, rTop, rs[1] * st.r * 1.1, 0.2), st.boot, { line, lw: 1, k: 1.8 })}</g>);
    if (st.bootTop) nodes.push(<g key="btt">{S(c, capsule(top, P2(top.x + (an.x - kn.x) * 0.08, top.y + (an.y - kn.y) * 0.08), rTop * 1.07, rTop * 1.05, 0), st.bootTop, { line, lw: 0.8, k: 0.8 })}</g>);
  }
  // foot blob: radius shifts between front-on (wide) and side-on (tall)
  const L2 = Math.hypot(toe.x - heel.x, toe.y - heel.y);
  const ratio = clamp(L2 / (P.foot * 1.0), 0, 1);
  const hh = P.ankle * 0.62;
  const rF = lerp((st.footR ?? 4.1), hh, ratio * 0.9);
  const hU = P2(heel.x, heel.y - rF * 0.92), tU = P2(toe.x, toe.y - rF * 0.82);
  const ftCol = st.bootH > 0 ? st.boot : st.shin;
  nodes.push(<g key="ft">{S(c, capsule(hU, tU, rF * 0.98, rF * 0.82, 0), ftCol, { line, lw: 1, k: 1.6 })}</g>);
  if (st.cap) nodes.push(<g key="cap">{S(c, capsule(P2(lerp(hU.x, tU.x, 0.72), lerp(hU.y, tU.y, 0.72)), tU, rF * 0.84, rF * 0.84, 0), st.cap, { line, lw: 0.7, k: 0.8 })}</g>);
  if (st.sole) nodes.push(<path key="sole" d={`M${f2(heel.x - rF * 0.8)} ${f2(heel.y + 0.3)}L${f2(toe.x + rF * 0.7)} ${f2(toe.y + 0.3)}`} stroke={st.sole} strokeWidth="1.6" strokeLinecap="round" />);
  if (st.toeUp) nodes.push(<g key="tu">{S(c, capsule(tU, P2(tU.x + (toe.x - heel.x >= 0 ? 1 : -1) * st.toeUp * 0.7 * ratio, tU.y - st.toeUp), rF * 0.6, rF * 0.3, 0), ftCol, { line, lw: 0.8, k: 0.8 })}</g>);
  if (extra) nodes.push(<g key="x">{extra}</g>);
  return { z: (hip.d + an.d) / 2 + 1.5 + (heel.d + toe.d) * 0.01, node: <g>{nodes}</g>, key: 'leg' + n };
}

export const jointPt = (j: J): Pt => ({ x: j.x, y: j.y });
export { mix, poly, open, closed, sstep };
