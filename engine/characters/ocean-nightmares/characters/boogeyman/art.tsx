// THE BOOGEYMAN — procedural gaunt nightmare entity: torn conical hat over a void face with pale ember eyes, ragged
// indigo coat of hanging strips, skeletal long-fingered hands, bare wrapped legs and the oversized cursed sack.
import React from 'react';
import { DEG, clamp, noise1 } from '../../../../core/math';
import { V3, V, add3, sub3, mul3, norm3, rotY, dirFrom, lerp3 } from '../../rig/vec3';
import { Layers, Pt, capsule, clipped, f1, mat, mix, poly, rgrad, ribbon, shaded, smoothPath, to2 } from '../../rig/paint';
import { HPose, TorsoRow, facePoint, solveH, torsoSections } from '../../rig/humanoid';
import { chainPath, limb, sectionAt, sphereAt, torsoPath } from '../../rig/humanoidArt';
import type { DrawResult, DrawState } from '../factory';
import type { Socket } from '../types';
import { DIMS, SACK } from './rig';

const ROWS: TorsoRow[] = [{ t: 0, w: 40, d: 26 }, { t: 0.3, w: 42, d: 27 }, { t: 0.7, w: 52, d: 29 }, { t: 0.92, w: 54, d: 26 }, { t: 1, w: 34, d: 20 }];
export const PAL = { coat: '#221b3d', coatL: '#43376f', skin: '#8f8c9b', burlap: '#7d6741', burlapD: '#47381f', rope: '#a58a5a', eye: '#f2ffb4', violet: '#9a6bff', paper: '#e8d9a0', glyph: '#b22a2a', voidc: '#08050f' };

export function draw(s: DrawState<HPose>): DrawResult {
  const { c, pose, L, frame, damage: dmg } = s;
  const P = c.proj;
  const J = solveH(pose, DIMS);
  const lay = new Layers();
  const sock: Socket[] = [];
  const z = (v: V3) => P(v).z;
  const sy = pose.yaw + pose.twist;
  const dis = clamp(pose.c3);
  const coat = mat(mix(PAL.coat, '#2b2a33', dmg * 0.2), L, { shade: '#0c0818', hi: PAL.coatL, line: '#050310' });
  const skin = mat(PAL.skin, L, { shade: '#4d4a5a', hi: '#cfcbdb', line: '#16121f' });
  const burlap = mat(PAL.burlap, L, { shade: PAL.burlapD, hi: '#b79d68', line: '#2a1f0e' });
  const open = s.weapon === 'drawn';

  // ---------- sack placement (3D axis from bottom -> mouth) ----------
  const carried = open ? clamp(pose.c1) : 0;
  const sackLen = SACK.len;
  const axisHeld = norm3(rotY(dirFrom(pose.wp, pose.wa, -1), sy));
  const baseHeld = sub3(J.handR, mul3(axisHeld, sackLen * SACK.grip));
  const axisBack = norm3(add3(add3(J.chestFrame.up, mul3(J.chestFrame.right, -0.55)), mul3(J.chestFrame.fwd, -0.4)));
  const baseBack = add3(add3(J.pelvis, mul3(J.hipFrame.fwd, -44)), add3(mul3(J.hipFrame.right, 30), V(0, -30, 0)));
  const sackAt = (Jx: ReturnType<typeof solveH>, p: HPose) => {
    const axH = norm3(rotY(dirFrom(p.wp, p.wa, -1), p.yaw + p.twist));
    const bH = sub3(Jx.handR, mul3(axH, sackLen * SACK.grip));
    const axB = norm3(add3(add3(Jx.chestFrame.up, mul3(Jx.chestFrame.right, -0.55)), mul3(Jx.chestFrame.fwd, -0.4)));
    const bB = add3(add3(Jx.pelvis, mul3(Jx.hipFrame.fwd, -44)), add3(mul3(Jx.hipFrame.right, 30), V(0, -30, 0)));
    const k = open ? clamp(p.c1) : 0;
    return { base: lerp3(bB, bH, k), axis: norm3(lerp3(axB, axH, k)) };
  };
  void axisHeld; void baseHeld; void axisBack; void baseBack; void carried;
  const cur = sackAt(J, pose);
  const lagPose = s.poseAt(5);
  const lagJ = solveH(lagPose, DIMS);
  const lagSack = sackAt(lagJ, lagPose);
  const swing = sub3(lagSack.base, cur.base);

  // ---------- coat strips (torn hem) ----------
  {
    const sec = sectionAt(J, ROWS, 0.04, 3);
    for (let k = 0; k < 16; k++) {
      const ph = (k / 16) * Math.PI * 2, ux = Math.sin(ph), fz = Math.cos(ph);
      const anchor = add3(add3(sec.c, mul3(sec.right, ux * (sec.w + 3))), mul3(sec.fwd, fz * (sec.d + 3)));
      const len = 205 + 55 * noise1(k * 1.7, 4) + (k % 3) * 18 - dmg * 20;
      const Jl = solveH(s.poseAt(4 + (k % 3)), DIMS);
      const lagv = sub3(Jl.pelvis, J.pelvis);
      const flutter = Math.sin(frame * 0.12 + k * 1.3) * 7 + pose.v * 20;
      const end = add3(add3(anchor, V(0, len, 0)), add3(add3(mul3(sec.right, ux * 26 + flutter * 0.4), mul3(sec.fwd, fz * 24 - flutter - pose.v * 14)), mul3(lagv, 1.2)));
      const mid = lerp3(anchor, end, 0.5);
      const a = to2(P(anchor)), e = to2(P(end)), m = to2(P(add3(mid, mul3(sec.right, ux * 10))));
      const w = 17 + (k % 2) * 4;
      const d = smoothPath([{ x: a.x - w, y: a.y }, { x: a.x + w, y: a.y }, { x: m.x + w * 0.9, y: m.y }, { x: e.x + w * 0.4, y: e.y - 8 }, { x: e.x, y: e.y + 14 + (k % 3) * 4 }, { x: e.x - w * 0.5, y: e.y - 6 }, { x: m.x - w * 0.9, y: m.y }], true, 0.5);
      lay.add(z(anchor) + (k % 2) * 0.3, shaded(c, d, k % 2 ? coat : mat('#17122d', L, { shade: '#07040f', line: '#040210' }), { k: 8, lw: 2 }));
    }
  }

  // ---------- legs: bare wrapped shins, long toes ----------
  (['L', 'R'] as const).forEach((side) => {
    const hip = side === 'L' ? J.hipL : J.hipR, knee = side === 'L' ? J.kneeL : J.kneeR, ank = side === 'L' ? J.ankleL : J.ankleR, heel = side === 'L' ? J.heelL : J.heelR, toe = side === 'L' ? J.toeL : J.toeR;
    const toes = [-0.7, 0, 0.7].map((o, i) => {
      const tp = add3(toe, add3(mul3(J.hipFrame.right, o * 12), mul3(J.hipFrame.fwd, 18 - Math.abs(o) * 6)));
      return <path key={i} d={capsule(to2(P(toe)), 4.2, to2(P(tp)), 2.8, 4)} fill={PAL.skin} stroke="#16121f" strokeWidth={1.4} />;
    });
    lay.add((z(hip) + z(knee) + z(ank)) / 3 + 2, <g>
      {limb(c, hip, 20, knee, 14.5, coat, { k: 6 })}{limb(c, knee, 13.5, ank, 8.5, skin, { k: 5 })}
      {[0.25, 0.45, 0.65, 0.82].map((u, i) => limb(c, lerp3(knee, ank, u - 0.04), 11 - u * 4, lerp3(knee, ank, u + 0.04), 10.4 - u * 4, mat('#5a4a34', L), { k: 2, lw: 1.2, key: i } as never))}
      {shaded(c, capsule(to2(P(heel)), 8, to2(P(toe)), 5), skin, { k: 3, lw: 1.6 })}{toes}
    </g>);
    sock.push({ id: `ground-${side.toLowerCase()}`, kind: 'ground', x: P(ank).x, y: 0 });
  });

  // ---------- sack (behind or in front depending on its depth) ----------
  {
    const N = 11;
    const pts: V3[] = [], ws: number[] = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const sag = Math.sin(u * Math.PI) * 0.5;
      const p = add3(add3(cur.base, mul3(cur.axis, sackLen * u)), mul3(swing, sag * 0.9 * (1 - u * 0.4)));
      pts.push(p);
      const bulge = 0.55 + 0.45 * Math.sin(Math.PI * Math.pow(u, 0.75));
      const gather = u > 0.84 ? 1 - ((u - 0.84) / 0.16) * 0.72 : 1;
      ws.push(92 * bulge * gather * (1 + 0.05 * Math.sin(frame * 0.1 + i) + pose.c2 * 0.07 * Math.sin(frame * 0.35 + i * 1.9)));
    }
    ws[0] = 24;
    const d = chainPath(P, pts, ws, false);
    const mouthP = to2(P(pts[N - 1]));
    const mid = to2(P(pts[4]));
    const ax2 = { x: P(pts[N - 1]).x - P(pts[0]).x, y: P(pts[N - 1]).y - P(pts[0]).y };
    const ang = (Math.atan2(ax2.y, ax2.x) * 180) / Math.PI;
    const nodes = (
      <g>
        {shaded(c, d, burlap, { k: 11, hk: 6, lw: 3 })}
        {clipped(c, d, <g>
          {Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${f1(mid.x - 150 + i * 12)},${f1(mid.y - 150)} l60,300`} stroke="#3a2d17" strokeWidth={1} opacity={0.35} />)}
          {Array.from({ length: 26 }, (_, i) => <path key={`b${i}`} d={`M${f1(mid.x + 150 - i * 12)},${f1(mid.y - 150)} l-60,300`} stroke="#3a2d17" strokeWidth={1} opacity={0.3} />)}
          {/* patches + stitches */}
          <g transform={`translate(${f1(mid.x)} ${f1(mid.y)}) rotate(${f1(ang + 90)})`}>
            <rect x={-30} y={-20} width={44} height={38} fill="#5d4a2a" stroke="#241a0a" strokeWidth={2} transform="rotate(-8)" />
            <path d="M-30,-20 l44,0 M-30,18 l44,0" stroke="#d6c79a" strokeWidth={1.4} strokeDasharray="4 4" transform="rotate(-8)" />
            <rect x={14} y={30} width={36} height={30} fill="#8a7248" stroke="#241a0a" strokeWidth={2} transform="rotate(10 30 45)" />
            {/* talisman seals */}
            <g transform="translate(-6 -64) rotate(6)"><rect width={22} height={46} fill={PAL.paper} stroke="#6b5a2a" strokeWidth={1.6} /><path d="M4,8 h14 M11,6 v34 M5,18 q6,-4 12,0 M5,28 q6,4 12,0" stroke={PAL.glyph} strokeWidth={2} fill="none" /></g>
            <g transform="translate(26 -4) rotate(-10)"><rect width={18} height={38} fill={PAL.paper} stroke="#6b5a2a" strokeWidth={1.6} /><path d="M3,7 h12 M9,5 v28 M4,16 q5,-4 10,0" stroke={PAL.glyph} strokeWidth={1.8} fill="none" /></g>
          </g>
          {/* hands pushing from inside */}
          {pose.c2 > 0.2 && [0, 1, 2].map((i) => { const ph = Math.sin(frame * 0.22 + i * 2.1); const o = pose.c2 * Math.max(0, ph); const bx = mid.x + Math.cos((ang + 90) * DEG + i * 2.4) * 36, by = mid.y + Math.sin((ang + 90) * DEG + i * 2.4) * 40;
            return <g key={i} opacity={0.4 + 0.5 * o}><ellipse cx={bx} cy={by} rx={14 + o * 6} ry={18 + o * 8} fill="#2a1f0e" opacity={0.4} />{[-1, 0, 1].map((f) => <path key={f} d={`M${f1(bx + f * 6)},${f1(by - 10)} l${f1(f * 2)},-16`} stroke="#241a0a" strokeWidth={3} strokeLinecap="round" opacity={0.8 * o} />)}</g>; })}
          {/* rope bands */}
          {[0.55, 0.8].map((u) => { const q = to2(P(pts[Math.round(u * (N - 1))])); const w = ws[Math.round(u * (N - 1))]; return <path key={u} d={`M${f1(q.x - Math.sin(ang * DEG) * w * 0 + Math.sin(ang * DEG) * w)},${f1(q.y - Math.cos(ang * DEG) * w)} L${f1(q.x - Math.sin(ang * DEG) * w)},${f1(q.y + Math.cos(ang * DEG) * w)}`} stroke={PAL.rope} strokeWidth={5} strokeDasharray="6 3" opacity={0.9} />; })}
        </g>)}
        {/* mouth: gathered neck + void when open */}
        {open ? (() => { const r = 34 + pose.c2 * 10 + (s.ability?.def.id === 'sack-capture' ? 22 : 0); const [gd, gf] = rgrad(c, [[0, '#0a0412', 1], [0.6, '#2a1050', 0.95], [1, PAL.violet, 0.8]], { cx: mouthP.x, cy: mouthP.y, r: r }); return <g>{gd}<ellipse cx={mouthP.x} cy={mouthP.y} rx={r * 0.55} ry={r} transform={`rotate(${f1(ang)} ${f1(mouthP.x)} ${f1(mouthP.y)})`} fill={gf} stroke="#2a1f0e" strokeWidth={3.4} />
          <ellipse cx={mouthP.x} cy={mouthP.y} rx={r * 0.55} ry={r} transform={`rotate(${f1(ang)} ${f1(mouthP.x)} ${f1(mouthP.y)})`} fill="none" stroke={PAL.rope} strokeWidth={4} strokeDasharray="7 3" /></g>; })()
          : <g><path d={`M${f1(mouthP.x - 14)},${f1(mouthP.y - 4)} q14,16 28,0`} stroke={PAL.rope} strokeWidth={6} fill="none" /><path d={`M${f1(mouthP.x)},${f1(mouthP.y)} l${f1(-12 + Math.sin(frame * 0.1) * 4)},26 M${f1(mouthP.x)},${f1(mouthP.y)} l${f1(14 + Math.sin(frame * 0.12) * 4)},22`} stroke={PAL.rope} strokeWidth={3.4} strokeLinecap="round" /></g>}
      </g>
    );
    const zs = z(lerp3(pts[0], pts[N - 1], 0.4));
    lay.add(carried > 0.5 ? zs + 3 : zs - 22, nodes);
    sock.push({ id: 'sack-mouth', kind: 'effect', x: mouthP.x, y: mouthP.y, angle: ang });
    sock.push({ id: 'sack-center', kind: 'effect', x: mid.x, y: mid.y });
    sock.push({ id: 'weapon-contact', kind: 'weapon-contact', x: to2(P(pts[3])).x, y: to2(P(pts[3])).y });
  }

  // ---------- torso (coat) ----------
  {
    const secs = torsoSections(J, ROWS);
    const front = P(J.chestFrame.fwd).z;
    const d = torsoPath(secs, P, 3);
    const colP = to2(P(J.neckBase));
    lay.add(z(J.chestFrame.c) * 0.5 + z(J.pelvis) * 0.5, <g>{shaded(c, d, coat, { k: 10, lw: 2.6 })}
      {clipped(c, d, <g>{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${f1(colP.x - 60 + i * 16)},${f1(colP.y)} q${i % 2 ? 6 : -6},70 ${f1((i - 3.5) * 3)},150`} stroke="#0b0716" strokeWidth={2.2} fill="none" opacity={0.7} />)}
        {front > 0.1 && <path d={`M${f1(colP.x - 6)},${f1(colP.y + 16)} L${f1(colP.x + 4)},${f1(colP.y + 150)}`} stroke={PAL.rope} strokeWidth={2.4} strokeDasharray="5 8" opacity={0.7} />}</g>)}</g>);
    // high torn collar
    const cp = to2(P(J.neckBase));
    lay.add(z(J.neckBase) + 2, shaded(c, poly([{ x: cp.x - 40, y: cp.y + 10 }, { x: cp.x - 30, y: cp.y - 30 }, { x: cp.x - 14, y: cp.y - 8 }, { x: cp.x + 14, y: cp.y - 8 }, { x: cp.x + 30, y: cp.y - 30 }, { x: cp.x + 40, y: cp.y + 10 }]), coat, { k: 6, lw: 2 }));
    if (dmg > 0.1) lay.add(z(J.chestFrame.c) + 1, <g opacity={clamp(front * 2)}>{Array.from({ length: Math.ceil(dmg * 5) }, (_, i) => <path key={i} d={`M${f1(colP.x - 20 + i * 11)},${f1(colP.y + 40 + i * 14)} l8,12 l-6,10`} stroke={PAL.violet} strokeWidth={2.4} fill="none" opacity={0.8} />)}</g>);
  }

  // ---------- arms ----------
  const finger = (base: Pt, dirA: number, len: number, curl: number, k: number) => {
    const a1 = dirA, a2 = dirA + curl * 60, a3 = dirA + curl * 120;
    const p1 = { x: base.x + Math.cos(a1 * DEG) * len * 0.5, y: base.y + Math.sin(a1 * DEG) * len * 0.5 };
    const p2 = { x: p1.x + Math.cos(a2 * DEG) * len * 0.35, y: p1.y + Math.sin(a2 * DEG) * len * 0.35 };
    const p3 = { x: p2.x + Math.cos(a3 * DEG) * len * 0.25, y: p2.y + Math.sin(a3 * DEG) * len * 0.25 };
    return <g key={k}><path d={ribbon([base, p1, p2, p3], [3.2, 2.7, 2.2, 1.4], { tip: true })} fill={PAL.skin} stroke="#16121f" strokeWidth={1.3} />
      <circle cx={p3.x + Math.cos(a3 * DEG) * 3} cy={p3.y + Math.sin(a3 * DEG) * 3} r={1.6} fill="#e6d9a0" /></g>;
  };
  (['L', 'R'] as const).forEach((side) => {
    const sh = side === 'L' ? J.shL : J.shR, el = side === 'L' ? J.elL : J.elR, wr = side === 'L' ? J.wrL : J.wrR, hand = side === 'L' ? J.handL : J.handR;
    const wp = to2(P(wr)), hp = to2(P(hand));
    const dirA = (Math.atan2(hp.y - wp.y, hp.x - wp.x) * 180) / Math.PI;
    const curl = clamp(pose.grip + (side === 'R' && carried > 0.5 ? 0.4 : 0), 0, 1.2);
    const sleeveEnd = lerp3(el, wr, 0.5);
    lay.add((z(sh) + z(el) + z(hand)) / 3 + 3, <g>
      {limb(c, sh, 14, el, 10.5, coat, { k: 6 })}{limb(c, el, 9.4, wr, 6.6, skin, { k: 4 })}{limb(c, el, 12.5, sleeveEnd, 9.5, coat, { k: 5 })}
      {[-1, 0, 1].map((o) => { const q = to2(P(add3(sleeveEnd, mul3(J.chestFrame.right, o * 6)))); return <path key={o} d={`M${f1(q.x)},${f1(q.y - 6)} l${f1(o * 2)},16`} stroke="#0b0716" strokeWidth={5} strokeLinecap="round" />; })}
      {shaded(c, capsule(wp, 6.4, hp, 7.4), skin, { k: 3, lw: 1.5 })}
      {[-0.42, -0.14, 0.14, 0.42].map((o, i) => finger(hp, dirA + o * 55 * (1 - curl * 0.4), 36 - Math.abs(o) * 14, curl, i))}
      {finger(hp, dirA + (side === 'L' ? 1 : -1) * 70, 22, curl * 0.7, 9)}
    </g>);
    // shoulder rags
    const sp = to2(P(add3(sh, V(0, -6, 0))));
    lay.add(z(sh) + 4, shaded(c, smoothPath([{ x: sp.x - 20, y: sp.y + 4 }, { x: sp.x - 8, y: sp.y - 16 }, { x: sp.x + 10, y: sp.y - 14 }, { x: sp.x + 22, y: sp.y + 6 }, { x: sp.x + 10, y: sp.y + 24 }, { x: sp.x - 10, y: sp.y + 22 }], true, 0.8), coat, { k: 5, lw: 2 }));
    sock.push({ id: `hand-${side.toLowerCase()}`, kind: side === 'R' ? 'weapon-grip' : 'effect', x: hp.x, y: hp.y });
  });

  // rope from right hand to sack mouth when slung
  // ---------- neck + head ----------
  const hd = J.head, R = hd.R, C = P(hd.c), faceFront = P(hd.fwd).z;
  lay.add(z(J.neckBase) + 3, limb(c, J.neckBase, 10, hd.c, 8.5, skin, { k: 3 }));
  const H = new Layers();
  H.add(0, shaded(c, capsule(to2(C), R, to2(P(add3(add3(hd.c, mul3(hd.up, -R * 0.7)), mul3(hd.fwd, R * 0.12)))), R * 0.7), mat('#0e0a18', L, { shade: '#04020a', hi: '#2a2142', line: '#020108' }), { k: 6, lw: 2.2 }));
  const fx = (u: number, v: number, dep = 1) => facePoint(hd, P, u, v, dep);
  const rollAng = (Math.atan2(P(add3(hd.c, hd.right)).y - C.y, P(add3(hd.c, hd.right)).x - C.x) * 180) / Math.PI;
  const F: React.ReactNode[] = [];
  const k = R / 34;
  {
    const [vd, vf] = rgrad(c, [[0, '#000', 0.95], [1, '#000', 0]], { cx: C.x, cy: C.y + 4, r: R * 1.1 });
    F.push(<g key="void">{vd}<circle cx={C.x} cy={C.y + 4} r={R * 1.1} fill={vf} /></g>);
  }
  [-1, 1].forEach((sd) => {
    const e = fx(sd * 0.4, -0.02);
    if (e.vis < 0.05) return;
    const ew = 12 * k * e.fore, eh = Math.max(0.8, 5 * k * clamp(pose.eyes, 0, 1.6));
    const tilt = sd * (pose.brow * 12 - 8 * (pose.brow < 0 ? 1 : 0)) * -1;
    const [gd, gf] = rgrad(c, [[0, PAL.eye, 0.9], [0.5, PAL.eye, 0.25], [1, PAL.eye, 0]], { cx: 0, cy: 0, r: 26 * k });
    F.push(<g key={sd} transform={`translate(${f1(e.x)} ${f1(e.y)}) rotate(${f1(rollAng + tilt)})`}>{gd}<circle r={26 * k} fill={gf} opacity={0.7} />
      <path d={`M${-ew},0 Q0,${f1(-eh * 1.7)} ${ew},0 Q0,${f1(eh * 0.9)} ${-ew},0 Z`} fill={PAL.eye} stroke="#d9c86a" strokeWidth={1} /><ellipse cx={pose.look * 3} rx={2.2 * k} ry={Math.max(0.6, eh * 0.8)} fill="#1a1010" /></g>);
  });
  { const m = fx(0, 0.5, 1.0);
    if (m.vis > 0.05) { const mw = 22 * k * m.fore, sm = pose.smile * 9 * k, mo = pose.mouth * 14 * k;
      const teeth = Array.from({ length: 9 }, (_, i) => { const u = i / 8 - 0.5; return `${f1(u * mw * 2)},${f1(-sm * (1 - 4 * u * u) + 2 * (i % 2 ? 1 : -1))}`; });
      F.push(<g key="grin" transform={`translate(${f1(m.x)} ${f1(m.y)}) rotate(${f1(rollAng)})`}>
        {mo > 1 && <path d={`M${-mw},${f1(-sm * 0.2)} Q0,${f1(mo * 2 + sm)} ${mw},${f1(-sm * 0.2)} Q0,${f1(-sm * 1.4)} ${-mw},${f1(-sm * 0.2)}`} fill={PAL.eye} opacity={0.9} />}
        <path d={`M${-mw},${f1(-sm * 0.3)} Q0,${f1(sm * 1.2 + 3)} ${mw},${f1(-sm * 0.3)}`} stroke={PAL.eye} strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.95} />
        <path d={'M' + teeth.join(' L')} stroke="#0a050f" strokeWidth={1.8} fill="none" opacity={0.8} transform={`translate(0 ${f1(sm * 0.5 + 1)})`} /></g>); } }
  if (faceFront > -0.3) H.add(1, <g>{F}</g>);
  // stringy hair
  [-1, 1, 0].forEach((sd, i) => {
    const pts: V3[] = [];
    for (let j = 0; j < 7; j++) { const Jh = j === 0 ? J : solveH(s.poseAt(j * 2.4), DIMS); pts.push(add3(add3(sphereAt(Jh.head, 180 - sd * 70 + (i === 2 ? 0 : 0), -0.1, 1.0), V(0, j * 26, 0)), add3(mul3(Jh.chestFrame.right, sd * 8 + Math.sin(frame * 0.1 + j + i) * j * 2), mul3(Jh.chestFrame.fwd, -j * 2)))); }
    H.add(-1, shaded(c, chainPath(P, pts, pts.map((_, j) => 4.4 * (1 - j / 8)), true), mat('#161224', L, { line: '#05030a' }), { k: 3, lw: 1.4 }));
  });
  // hat: torn conical (nón-lá inspired), brim ring + cone
  {
    const brimR = 2.15, ringLat = 0.32;
    const ring: { p: Pt; zz: number }[] = [];
    for (let th = -180; th < 180; th += 15) { const q = P(sphereAt(hd, th, ringLat, brimR)); ring.push({ p: { x: q.x, y: q.y + 2 * Math.sin(th * 0.07) }, zz: q.z - C.z }); }
    const apex = P(add3(hd.c, add3(mul3(hd.up, R * 2.5), mul3(hd.fwd, -R * 0.1))));
    const backRing = ring.filter((r) => r.zz <= 0).map((r) => r.p), frontRing = ring.filter((r) => r.zz > 0).map((r) => r.p);
    const hatM = mat('#5a4a30', L, { shade: '#241b0e', hi: '#a68d58', line: '#150f06' });
    const allRing = ring.map((r) => r.p);
    const cone = smoothPath([...frontRing.length ? [frontRing[0]] : [], { x: apex.x, y: apex.y }, ...(frontRing.length ? [frontRing[frontRing.length - 1]] : []), ...frontRing.slice().reverse().slice(1, -1)], true, 0.4);
    void cone; void backRing;
    // outline of the whole conical hat = hull of ring + apex (convex shape)
    const xs = allRing.map((p) => p.x), left = allRing[xs.indexOf(Math.min(...xs))], right = allRing[xs.indexOf(Math.max(...xs))];
    const sorted = [...allRing].sort((a, b) => a.x - b.x);
    const lower: Pt[] = [], upper: Pt[] = [];
    const midY = (left.y + right.y) / 2;
    sorted.forEach((p) => (p.y >= midY ? lower : upper).push(p));
    const hull = [apex, right, ...lower.slice().reverse(), left];
    void upper;
    const hd1 = smoothPath(hull.map((p) => ({ x: p.x, y: p.y })), true, 0.25);
    const ringPath = (pts: Pt[]) => 'M' + pts.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' L');
    H.add(2, <g>
      {shaded(c, poly([{ x: apex.x, y: apex.y }, { x: right.x, y: right.y }, ...lower.slice().reverse(), { x: left.x, y: left.y }]), hatM, { k: 14, hk: 8, lw: 2.6 })}
      {clipped(c, poly([{ x: apex.x, y: apex.y }, { x: right.x, y: right.y }, ...lower.slice().reverse(), { x: left.x, y: left.y }]), <g>
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${f1(apex.x)},${f1(apex.y)} L${f1(left.x + (right.x - left.x) * (i / 11))},${f1(midY + 30)}`} stroke="#2b200f" strokeWidth={1.6} opacity={0.6} />)}
        {Array.from({ length: 5 }, (_, i) => { const u = 0.2 + i * 0.18; return <path key={`r${i}`} d={`M${f1(left.x + (apex.x - left.x) * (1 - u))},${f1(left.y + (apex.y - left.y) * (1 - u))} Q${f1(apex.x)},${f1(apex.y + (left.y - apex.y) * (1 - u) + 18)} ${f1(right.x + (apex.x - right.x) * (1 - u))},${f1(right.y + (apex.y - right.y) * (1 - u))}`} stroke="#2b200f" strokeWidth={1.4} fill="none" opacity={0.5} />; })}
      </g>)}
      <path d={ringPath(frontRing)} stroke="#150f06" strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d={ringPath(frontRing)} stroke="#a68d58" strokeWidth={1.8} fill="none" strokeDasharray="6 5" />
      {[0.1, 0.5, 0.9].map((u, i) => { const q = frontRing[Math.floor(u * (frontRing.length - 1))]; return q ? <path key={i} d={`M${f1(q.x)},${f1(q.y)} l${f1((i - 1) * 4)},${f1(18 + i * 8)} l5,-3`} stroke="#241b0e" strokeWidth={4} strokeLinecap="round" /> : null; })}
    </g>);
    void hd1;
    sock.push({ id: 'hat-apex', kind: 'effect', x: apex.x, y: apex.y });
  }
  lay.add(z(hd.c) + 6, <g>{H.render()}</g>);
  sock.push({ id: 'eyes', kind: 'face', x: C.x, y: C.y });

  const bone = (a: V3, b: V3, col: string) => <line x1={P(a).x} y1={P(a).y} x2={P(b).x} y2={P(b).y} stroke={col} strokeWidth={4} strokeLinecap="round" />;
  const rig = <g>{bone(J.pelvis, J.neckBase, '#ffd24a')}{bone(J.neckBase, J.head.c, '#ffd24a')}{bone(J.hipL, J.kneeL, '#7dff9a')}{bone(J.kneeL, J.ankleL, '#7dff9a')}{bone(J.hipR, J.kneeR, '#7dff9a')}{bone(J.kneeR, J.ankleR, '#7dff9a')}{bone(J.shL, J.elL, '#6fd8ff')}{bone(J.elL, J.handL, '#6fd8ff')}{bone(J.shR, J.elR, '#6fd8ff')}{bone(J.elR, J.handR, '#6fd8ff')}{bone(J.shL, J.shR, '#ffd24a')}
    {[J.pelvis, J.neckBase, J.kneeL, J.kneeR, J.ankleL, J.ankleR, J.shL, J.shR, J.elL, J.elR, J.handL, J.handR, J.head.c].map((p, i) => <circle key={i} cx={P(p).x} cy={P(p).y} r={5.5} fill="#fff" stroke="#111" strokeWidth={2} />)}</g>;
  return { body: <g opacity={1 - dis * 0.9}>{lay.render()}</g>, rig, sockets: sock, shadow: { rx: 130, ry: 15, cx: P(J.pelvis).x * 0.5 } };
}
