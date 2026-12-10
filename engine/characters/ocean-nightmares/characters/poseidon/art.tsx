// POSEIDON — procedural body, armour, robes, hair, beard, crown and face. Original design: a weathered, majestic sea
// god in abyssal-teal scale armour and gilded coral regalia; silver braided beard, deep-navy tide cloak.
import React from 'react';
import { DEG, clamp, lerp, noise1 } from '../../../../core/math';
import { V3, V, add3, sub3, mul3, norm3, rotY, dirFrom, lerp3 } from '../../rig/vec3';
import { Ctx, Layers, Mat, Pt, capsule, clipped, f1, mat, mix, poly, ribbon, rgrad, shaded, smoothPath, to2, dark, lite } from '../../rig/paint';
import { HPose, HJoints, TorsoRow, facePoint, solveH, surf } from '../../rig/humanoid';
import { bandSegment, capPath, chainPath, limb, offhandIK, rowAt, sectionAt, sheetPath, sphereAt, torsoPath } from '../../rig/humanoidArt';
import { torsoSections } from '../../rig/humanoid';
import type { DrawResult, DrawState } from '../factory';
import type { Socket } from '../types';
import { DIMS } from './rig';
import { TRIDENT, drawTrident } from './weapon';

const ROWS: TorsoRow[] = [
  { t: 0, w: 48, d: 33 }, { t: 0.14, w: 45, d: 32 }, { t: 0.4, w: 55, d: 38 }, { t: 0.66, w: 69, d: 44 }, { t: 0.88, w: 73, d: 41 }, { t: 1, w: 52, d: 31 },
];

export const PAL = {
  skin: '#bb815b', hair: '#e9f1f3', beard: '#dce8ed', teal: '#1b7b8b', tealD: '#0f4a5d', gold: '#d3a64a', pearl: '#f0ead9', navy: '#10295a', lining: '#2b8fa9', coral: '#e2655c', leather: '#4a2f26', aqua: '#7ff8ea',
};

export function draw(s: DrawState<HPose>): DrawResult {
  const { c, pose, L, frame, damage: dmg } = s;
  const P = c.proj;
  const J = solveH(pose, DIMS);
  const lay = new Layers();
  const tint = (col: string) => mix(col, '#40342f', dmg * 0.25);
  const skin = mat(PAL.skin, L, { shade: '#7b4a3b', hi: '#e0a67a', line: '#3b2018' });
  const teal = mat(tint(PAL.teal), L, { line: '#062a34', hi: '#6fd5d0' });
  const gold = mat(PAL.gold, L, { shade: '#8d5f26', hi: '#ffe9a0', line: '#4b2f10' });
  const leather = mat(PAL.leather, L, { line: '#1c0f0c' });
  const navy = mat(PAL.navy, L, { shade: '#07142f', hi: '#2f5da5', line: '#040b1c' });
  const hairM = mat(PAL.hair, L, { shade: '#8ea6b5', hi: '#ffffff', line: '#44566a' });
  const beardM = mat(PAL.beard, L, { shade: '#8ea6b5', hi: '#ffffff', line: '#44566a' });
  const sock: Socket[] = [];
  const z = (v: V3) => P(v).z;
  const sy = pose.yaw + pose.twist;

  // ---------- weapon placement ----------
  const axisLocal = norm3(rotY(dirFrom(pose.wp, pose.wa, -1), sy));
  const W = TRIDENT;
  let wBase: V3 = sub3(J.handR, mul3(axisLocal, W.len * W.grip));
  let axis = axisLocal;
  if (s.weapon === 'stowed') {
    wBase = add3(add3(J.pelvis, mul3(J.hipFrame.fwd, -34)), mul3(J.hipFrame.right, -22));
    axis = norm3(add3(add3(J.chestFrame.up, mul3(J.chestFrame.right, -0.3)), mul3(J.chestFrame.fwd, -0.12)));
  }
  const showWeapon = s.weapon !== 'hidden';
  const glow = clamp(pose.c3 + (s.ability?.def.id === 'leviathan-lance' ? 0.3 : 0));

  // off-hand grip
  let handL = J.handL, elL = J.elL, wrL = J.wrL;
  if (showWeapon && s.weapon === 'drawn' && pose.c2 > 0.02) {
    const g = add3(wBase, mul3(axis, W.len * 0.66));
    const r = offhandIK(J, DIMS, 'L', g, clamp(pose.c2));
    handL = r.hand; elL = r.el; wrL = r.wr;
  }

  // ---------- cape (pose-history cloth) ----------
  {
    const rows = 8;
    const left: V3[] = [], right: V3[] = [];
    for (let i = 0; i < rows; i++) {
      const Jh = i === 0 ? J : solveH(s.poseAt(i * 2.4), DIMS);
      const back = 12 + i * 8 + pose.v * i * 6 + Math.sin(frame * 0.09 + i * 0.8) * i * 2.2;
      const spread = 6 + i * 7.5;
      const drop = i * 44;
      const ox = noise1(frame * 0.05 + i * 0.6, 3) * i * 2;
      const a = add3(Jh.shL, add3(mul3(Jh.chestFrame.fwd, -back), add3(mul3(Jh.chestFrame.right, spread + ox), V(0, drop - i * i * 0.8, 0))));
      const b = add3(Jh.shR, add3(mul3(Jh.chestFrame.fwd, -back), add3(mul3(Jh.chestFrame.right, -spread + ox), V(0, drop - i * i * 0.8, 0))));
      left.push(a); right.push(b);
    }
    // torn hem when damaged
    const d = sheetPath(P, left, right, 0.7);
    const mid = left.concat(right).reduce((acc, p) => acc + z(p), 0) / (left.length * 2);
    const node = (
      <g>
        {shaded(c, d, navy, { k: 12, hk: 4, lw: 2.6 })}
        {clipped(c, d, <g>
          {Array.from({ length: 6 }, (_, k) => {
            const u = (k + 1) / 7;
            const pts = left.map((p, i) => to2(P(lerp3(p, right[i], u))));
            return <path key={k} d={'M' + pts.map((q) => `${f1(q.x)},${f1(q.y)}`).join(' L')} stroke={k % 2 ? '#2f5da5' : '#071a3c'} strokeWidth={2.4} fill="none" opacity={0.55} />;
          })}
          {/* aqua hem trim */}
          <path d={'M' + left.slice(-2).concat(right.slice(-2).reverse()).map((p) => { const q = P(p); return `${f1(q.x)},${f1(q.y)}`; }).join(' L')} stroke={PAL.aqua} strokeWidth={5} fill="none" opacity={0.8} />
          {Array.from({ length: 8 }, (_, k) => {
            const q = P(lerp3(left[6], right[6], (k + 0.5) / 8));
            return <path key={k} d={`M${f1(q.x - 9)},${f1(q.y)} q9,-12 18,0`} stroke={PAL.gold} strokeWidth={2} fill="none" opacity={0.75} />;
          })}
        </g>)}
      </g>
    );
    lay.add(mid - 14, node);
  }

  // ---------- long hair behind ----------
  const hd = J.head;
  const locks: { th: number; lat: number; len: number; w: number }[] = [
    { th: 180, lat: 0.1, len: 8, w: 15 }, { th: 150, lat: 0.25, len: 7, w: 13 }, { th: -150, lat: 0.25, len: 7, w: 13 }, { th: 120, lat: 0.0, len: 6, w: 10 }, { th: -120, lat: 0.0, len: 6, w: 10 },
  ];
  locks.forEach((l, k) => {
    const pts: V3[] = [];
    for (let i = 0; i < l.len; i++) {
      const Jh = i === 0 ? J : solveH(s.poseAt(i * 2.6), DIMS);
      const anchor = sphereAt(Jh.head, l.th, l.lat, 1.02);
      const fall = add3(V(0, i * 30, 0), add3(mul3(Jh.chestFrame.fwd, -i * 3.6 - pose.v * i * 5), mul3(Jh.chestFrame.right, Math.sin(frame * 0.07 + i * 0.7 + k) * i * 2.4 + Math.sign(l.th) * i * 2)));
      pts.push(add3(anchor, fall));
    }
    const widths = pts.map((_, i) => l.w * (1 - (i / l.len) * 0.7) * (i === l.len - 1 ? 0.2 : 1));
    const d = chainPath(P, pts, widths, true);
    lay.add(z(pts[2]) - 10, shaded(c, d, hairM, { k: 4, lw: 1.8 }));
  });

  // ---------- legs ----------
  const leg = (side: 'L' | 'R') => {
    const hip = side === 'L' ? J.hipL : J.hipR, knee = side === 'L' ? J.kneeL : J.kneeR, ank = side === 'L' ? J.ankleL : J.ankleR;
    const heel = side === 'L' ? J.heelL : J.heelR, toe = side === 'L' ? J.toeL : J.toeR;
    const mz = (z(hip) + z(knee) + z(ank)) / 3;
    const n = (
      <g>
        {limb(c, hip, 27, knee, 21, skin, { k: 8 })}
        {limb(c, knee, 20, ank, 12.5, skin, { k: 6 })}
        {/* sandal */}
        {shaded(c, capsule(to2(P(heel)), 9, to2(P(toe)), 7.2), leather, { k: 3, lw: 1.8 })}
        {/* greave */}
        {limb(c, lerp3(knee, ank, 0.12), 21.5, lerp3(knee, ank, 0.92), 13.8, teal, { k: 6, lw: 2.2 })}
        {limb(c, lerp3(knee, ank, 0.1), 22.5, lerp3(knee, ank, 0.2), 22, gold, { k: 3, lw: 1.5 })}
        {limb(c, lerp3(knee, ank, 0.84), 15, lerp3(knee, ank, 0.94), 14.5, gold, { k: 3, lw: 1.5 })}
        {/* knee shell */}
        {shaded(c, capsule(to2(P(add3(knee, mul3(side === 'L' ? J.hipFrame.fwd : J.hipFrame.fwd, 14)))), 14, to2(P(add3(knee, mul3(J.hipFrame.fwd, 15)))), 13), teal, { k: 5, lw: 2 })}
      </g>
    );
    lay.add(mz + 2, n);
    sock.push({ id: `ground-${side.toLowerCase()}`, kind: 'ground', x: P(ank).x, y: 0 });
  };
  leg('L'); leg('R');

  // ---------- pteryges + tabard ----------
  {
    const sec = sectionAt(J, ROWS, 0.02, 2);
    for (let k = 0; k < 12; k++) {
      const ph = (k / 12) * Math.PI * 2;
      const ux = Math.sin(ph), fz = Math.cos(ph);
      const anchor = add3(add3(sec.c, mul3(sec.right, ux * (sec.w + 2))), mul3(sec.fwd, fz * (sec.d + 2)));
      const Jl = solveH(s.poseAt(3), DIMS);
      const sw = sub3(Jl.pelvis, J.pelvis);
      const end = add3(add3(anchor, V(0, 74 + Math.sin(frame * 0.1 + k) * 2, 0)), add3(add3(mul3(sec.right, ux * 10), mul3(sec.fwd, fz * 10)), mul3(sw, 0.8)));
      const a2 = to2(P(anchor)), e2 = to2(P(end));
      const dx = Math.abs(Math.cos(ph - s.yaw * DEG * 0)) * 0; void dx;
      const d = poly([{ x: a2.x - 12, y: a2.y }, { x: a2.x + 12, y: a2.y }, { x: e2.x + 9, y: e2.y }, { x: e2.x, y: e2.y + 6 }, { x: e2.x - 9, y: e2.y }]);
      lay.add(z(anchor) + 0.5, <g>{shaded(c, d, leather, { k: 5, lw: 1.8 })}<path d={`M${f1(a2.x - 10)},${f1(a2.y + 12)} L${f1(a2.x + 10)},${f1(a2.y + 12)}`} stroke={PAL.gold} strokeWidth={2.4} opacity={0.9} /></g>);
    }
    // front tabard (flowing sash)
    const rows = 6; const l: V3[] = [], r: V3[] = [];
    for (let i = 0; i < rows; i++) {
      const Jh = i === 0 ? J : solveH(s.poseAt(i * 2), DIMS);
      const o = add3(Jh.pelvis, add3(mul3(Jh.hipFrame.fwd, 36 + i * 3 + Math.sin(frame * 0.1 + i) * 2), V(0, 10 + i * 26, 0)));
      l.push(add3(o, mul3(Jh.hipFrame.right, 18 - i))); r.push(add3(o, mul3(Jh.hipFrame.right, -18 + i)));
    }
    const d = sheetPath(P, l, r, 0.6);
    lay.add(z(l[2]) + 1.2, <g>{shaded(c, d, mat(PAL.lining, L, { line: '#05303d' }), { k: 6, lw: 2 })}<path d={`M${f1(P(l[5]).x)},${f1(P(l[5]).y)} L${f1(P(r[5]).x)},${f1(P(r[5]).y)}`} stroke={PAL.gold} strokeWidth={3} /></g>);
  }

  // ---------- torso ----------
  {
    const secs = torsoSections(J, ROWS);
    const mz = z(J.chestFrame.c) * 0.5 + z(J.pelvis) * 0.5;
    const d = torsoPath(secs, P);
    const cx = P(J.pelvis);
    void cx;
    const frontVis = P(J.chestFrame.fwd).z, backVis = -frontVis;
    const N: React.ReactNode[] = [];
    N.push(shaded(c, d, skin, { k: 10, lw: 2.6 }));
    const sdFront = (t: number, u: number, side: number, lift = 0) => P(surf(sectionAt(J, ROWS, t), u, side, lift));
    const line = (pts: Pt[], col: string, w: number, o = 0.6) => <path d={smoothPath(pts, false, 1)} stroke={col} strokeWidth={w} fill="none" opacity={o} strokeLinecap="round" />;
    if (frontVis > 0.05) {
      const o = clamp(frontVis * 1.4);
      N.push(<g key="f" opacity={o}>
        {[-1, 1].map((sd) => line([sdFront(0.88, sd * 0.1, 1), sdFront(0.8, sd * 0.45, 1), sdFront(0.66, sd * 0.8, 1)], '#6d3a2b', 2.4))}
        {[-1, 1].map((sd) => line([sdFront(0.62, sd * 0.2, 1), sdFront(0.58, sd * 0.55, 1), sdFront(0.62, sd * 0.85, 1)], '#6d3a2b', 2.2, 0.5))}
        {line([sdFront(0.9, 0, 1), sdFront(0.66, 0, 1), sdFront(0.46, 0, 1)], '#6d3a2b', 2, 0.5)}
        {[0.3, 0.42, 0.54].map((t, i) => <g key={i}>{line([sdFront(t, -0.5, 1), sdFront(t, -0.1, 1)], '#6d3a2b', 1.8, 0.4)}{line([sdFront(t, 0.1, 1), sdFront(t, 0.5, 1)], '#6d3a2b', 1.8, 0.4)}</g>)}
        {/* collarbone */}
        {line([sdFront(0.97, -0.6, 1), sdFront(0.96, -0.2, 1)], '#6d3a2b', 2, 0.5)}{line([sdFront(0.96, 0.2, 1), sdFront(0.97, 0.6, 1)], '#6d3a2b', 2, 0.5)}
      </g>);
    }
    if (backVis > 0.05) {
      N.push(<g key="b" opacity={clamp(backVis * 1.4)}>
        {line([sdFront(0.95, 0, -1), sdFront(0.5, 0, -1), sdFront(0.15, 0, -1)], '#6d3a2b', 2.2, 0.55)}
        {[-1, 1].map((sd) => line([sdFront(0.86, sd * 0.2, -1), sdFront(0.74, sd * 0.55, -1), sdFront(0.56, sd * 0.4, -1)], '#6d3a2b', 2.4, 0.5))}
      </g>);
    }
    // scale waist-guard (front + back)
    const guard = torsoSections(J, [0.06, 0.2, 0.36, 0.5].map((t) => ({ ...rowAt(ROWS, t), t, w: rowAt(ROWS, t).w + 3.5, d: rowAt(ROWS, t).d + 3.5 })));
    const gd = torsoPath(guard, P);
    const scales: React.ReactNode[] = [];
    for (let row = 0; row < 11; row++) for (let col = 0; col < 10; col++) {
      const t = 0.07 + row * 0.042, u = -0.92 + (col + (row % 2) * 0.5) * 0.19;
      if (Math.abs(u) > 0.97) continue;
      for (const side of [1, -1]) {
        const sec = sectionAt(J, ROWS, t, 3.5);
        const p3 = surf(sec, u, side);
        const nrm = add3(mul3(sec.fwd, side * Math.sqrt(Math.max(0, 1 - u * u))), mul3(sec.right, u));
        const vz = P(nrm).z;
        if (vz < 0.05) continue;
        const q = P(p3);
        const w = 8.4 * Math.max(0.3, vz);
        scales.push(<path key={`${row}-${col}-${side}`} d={`M${f1(q.x - w)},${f1(q.y - 4)} Q${f1(q.x - w)},${f1(q.y + 8)} ${f1(q.x)},${f1(q.y + 9)} Q${f1(q.x + w)},${f1(q.y + 8)} ${f1(q.x + w)},${f1(q.y - 4)} Z`} fill={(row + col) % 5 === 0 ? mix(PAL.teal, '#9be7df', 0.25) : PAL.teal} stroke="#06303b" strokeWidth={1.3} />);
      }
    }
    N.push(<g key="g">{shaded(c, gd, teal, { k: 8, lw: 2.4 })}{clipped(c, gd, <g>{scales}</g>)}</g>);
    // belt
    {
      const bs = torsoSections(J, [{ ...rowAt(ROWS, 0.04), t: 0.04, w: rowAt(ROWS, 0.04).w + 5, d: rowAt(ROWS, 0.04).d + 5 }, { ...rowAt(ROWS, 0.11), t: 0.11, w: rowAt(ROWS, 0.11).w + 5, d: rowAt(ROWS, 0.11).d + 5 }]);
      N.push(shaded(c, torsoPath(bs, P), gold, { k: 4, lw: 2.2 }));
      if (frontVis > 0.1) { const q = sdFront(0.075, 0, 1, 3); N.push(<g key="clasp" opacity={clamp(frontVis * 1.6)}><circle cx={q.x} cy={q.y} r={10 * Math.max(0.5, frontVis)} fill={PAL.pearl} stroke="#6f5a2a" strokeWidth={2} /><circle cx={q.x - 2} cy={q.y - 3} r={3} fill="#fff" opacity={0.8} /></g>); }
    }
    // baldric strap + medallion
    if (frontVis > 0.05) {
      const pts = [sdFront(0.92, 0.7, 1, 1), sdFront(0.7, 0.3, 1, 1), sdFront(0.45, -0.25, 1, 1), sdFront(0.14, -0.8, 1, 1)];
      N.push(<g key="bald" opacity={clamp(frontVis * 1.5)}><path d={ribbon(pts, [7, 7, 7, 7])} fill="#3d2a24" stroke="#150a07" strokeWidth={1.8} /><path d={'M' + pts.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' L')} stroke={PAL.gold} strokeWidth={1.4} strokeDasharray="3 7" fill="none" /></g>);
      const m = sdFront(0.62, 0.02, 1, 2);
      N.push(<g key="med" opacity={clamp(frontVis * 1.5)}>{shaded(c, capsule(m, 15 * frontVis + 3, m, 15 * frontVis + 3), gold, { k: 4, lw: 2.2 })}
        <path d={`M${f1(m.x - 8)},${f1(m.y + 4)} q2,-12 9,-9 q7,3 2,9 q-4,4 -8,0`} stroke="#6b3d12" strokeWidth={1.8} fill="none" /><circle cx={m.x + 1} cy={m.y} r={2.4} fill={PAL.aqua} /></g>);
      sock.push({ id: 'chest-gem', kind: 'effect', x: m.x, y: m.y });
    }
    // damage cracks on the armour
    if (dmg > 0.08) {
      const cr: React.ReactNode[] = [];
      for (let i = 0; i < Math.ceil(dmg * 6); i++) {
        const a = sdFront(0.12 + (i * 0.13) % 0.4, -0.7 + ((i * 0.37) % 1.4), 1);
        cr.push(<path key={i} d={`M${f1(a.x)},${f1(a.y)} l${6 + i},${5} l-3,${9} l${8},${7}`} stroke="#041a20" strokeWidth={2.2} fill="none" />);
      }
      N.push(<g key="crk" opacity={clamp(frontVis * 1.5)}>{cr}</g>);
    }
    lay.add(mz, <g>{N}</g>);
  }

  // ---------- arms ----------
  const arm = (side: 'L' | 'R') => {
    const sh = side === 'L' ? J.shL : J.shR;
    const el = side === 'L' ? elL : J.elR, wr = side === 'L' ? wrL : J.wrR, hand = side === 'L' ? handL : J.handR;
    const mz = (z(sh) + z(el) + z(hand)) / 3;
    const grip = showWeapon && s.weapon === 'drawn' && (side === 'R' || pose.c2 > 0.5);
    const hp = to2(P(hand));
    const ax2 = to2(P(add3(hand, axis)));
    const sd = (ax2.x - hp.x) || 0.001, sdy = ax2.y - hp.y; const sl = Math.hypot(sd, sdy) || 1;
    const ux = sd / sl, uy = sdy / sl;
    const n = (
      <g>
        {limb(c, sh, 20, el, 15.5, skin, { k: 7 })}
        {limb(c, el, 15, wr, 11.5, skin, { k: 6 })}
        {/* bracer */}
        {limb(c, lerp3(el, wr, 0.3), 15.8, lerp3(el, wr, 0.95), 13, teal, { k: 5, lw: 2 })}
        {limb(c, lerp3(el, wr, 0.3), 16.4, lerp3(el, wr, 0.38), 16, gold, { k: 3, lw: 1.5 })}
        {limb(c, lerp3(el, wr, 0.88), 14, lerp3(el, wr, 0.97), 13.5, gold, { k: 3, lw: 1.5 })}
        {/* hand */}
        {shaded(c, capsule(to2(P(wr)), 10.5, hp, 10), skin, { k: 4, lw: 2 })}
        {grip && [0, 1, 2, 3].map((i) => (
          <path key={i} d={capsule({ x: hp.x - uy * 9 + ux * (i - 1.5) * 5.4, y: hp.y + ux * 9 + uy * (i - 1.5) * 5.4 }, 2.8, { x: hp.x + uy * 9 + ux * (i - 1.5) * 5.4, y: hp.y - ux * 9 + uy * (i - 1.5) * 5.4 }, 2.8, 3)} fill={mix(PAL.skin, '#000', 0.15)} stroke="#3b2018" strokeWidth={1.2} />
        ))}
        {!grip && <><path d={capsule({ x: hp.x + 4, y: hp.y + 2 }, 3, { x: hp.x + 10, y: hp.y + 11 }, 2.6, 3)} fill={PAL.skin} stroke="#3b2018" strokeWidth={1.2} /><path d={capsule({ x: hp.x - 4, y: hp.y + 3 }, 3, { x: hp.x - 5, y: hp.y + 13 }, 2.6, 3)} fill={PAL.skin} stroke="#3b2018" strokeWidth={1.2} /></>}
      </g>
    );
    lay.add(mz + 3 + (side === 'R' ? 0.5 : 0), n);
    // pauldron
    const out = norm3(sub3(sh, J.chestFrame.c));
    const pc = P(add3(sh, add3(mul3(out, 12), V(0, -8, 0))));
    const pn = (
      <g>
        {shaded(c, capsule(to2(pc), 33, to2(P(add3(sh, add3(mul3(out, 30), V(0, 12, 0))))), 25), teal, { k: 8, lw: 2.6 })}
        {[0, 1, 2].map((i) => { const a = to2(pc); return <path key={i} d={`M${f1(a.x - 24 + i * 6)},${f1(a.y - 8 + i * 3)} q${f1(18 - i * 2)},${f1(-22 + i * 4)} ${f1(46 - i * 12)},${f1(-4 + i * 8)}`} stroke={PAL.gold} strokeWidth={3.2 - i * 0.5} fill="none" opacity={0.9} />; })}
        <circle cx={pc.x + (side === 'L' ? 10 : -10)} cy={pc.y + 6} r={5.5} fill={PAL.pearl} stroke="#6f5a2a" strokeWidth={1.6} />
        {(() => { const tip = P(add3(sh, add3(mul3(out, 40), V(0, -38, 0)))); return shaded(c, poly([{ x: pc.x - 12, y: pc.y - 18 }, { x: tip.x, y: tip.y }, { x: pc.x + 12, y: pc.y - 18 }]), gold, { k: 3, lw: 1.8 }); })()}
      </g>
    );
    lay.add(z(sh) + 5, pn);
    sock.push({ id: `hand-${side.toLowerCase()}`, kind: side === 'R' ? 'weapon-grip' : 'effect', x: hp.x, y: hp.y });
  };
  arm('L'); arm('R');

  // ---------- weapon ----------
  if (showWeapon) {
    const w = drawTrident(c, wBase, axis, pose.wr, glow, dmg);
    lay.add(s.weapon === 'stowed' ? z(J.pelvis) - 30 : z(J.handR) + 1.5, w.node);
    const q = (v: V3) => to2(P(v));
    sock.push({ id: 'weapon-tip', kind: 'weapon-contact', x: q(w.tip).x, y: q(w.tip).y, angle: (Math.atan2(q(w.tip).y - q(w.hub).y, q(w.tip).x - q(w.hub).x) * 180) / Math.PI });
    sock.push({ id: 'weapon-prong-l', kind: 'weapon-contact', x: q(w.prongL).x, y: q(w.prongL).y });
    sock.push({ id: 'weapon-prong-r', kind: 'weapon-contact', x: q(w.prongR).x, y: q(w.prongR).y });
    sock.push({ id: 'weapon-hub', kind: 'effect', x: q(w.hub).x, y: q(w.hub).y });
    sock.push({ id: 'weapon-butt', kind: 'weapon-contact', x: q(w.butt).x, y: q(w.butt).y });
  }

  // ---------- neck + head group ----------
  const headZ = z(hd.c);
  const C = P(hd.c);
  lay.add(z(J.neckBase) + 4, limb(c, J.neckBase, 18, add3(hd.c, mul3(hd.up, -hd.R * 0.5)), 15.5, skin, { k: 6 }));
  const R = hd.R;
  const chin = to2(P(add3(add3(hd.c, mul3(hd.up, -R * 0.92)), mul3(hd.fwd, R * 0.22))));
  const faceFront = P(hd.fwd).z; // >0 facing viewer
  const H = new Layers();
  H.add(0, shaded(c, capsule(to2(C), R, chin, R * 0.7), skin, { k: 7, lw: 2.6 }));

  // ears
  [-1, 1].forEach((sd) => {
    const e = facePoint(hd, P, sd * 0.98, 0.0, 0.0);
    if (e.vis > 0.15) H.add(0.2, shaded(c, capsule({ x: e.x, y: e.y - 6 }, 5, { x: e.x - sd * 2, y: e.y + 8 }, 4), skin, { k: 2, lw: 1.5 }));
  });

  // hair cap (silhouette-correct) — hairline recedes slightly
  const hairD = capPath(hd, P, (th) => 0.12 + 0.42 * Math.max(0, Math.cos(th * DEG)) ** 1.5 - 0.5 * Math.max(0, -Math.cos(th * DEG)) + (Math.abs(Math.sin(th * DEG)) > 0.9 ? -0.1 : 0), 1.07);
  if (hairD) H.add(0.4, <g>{shaded(c, hairD, hairM, { k: 5, lw: 2.4 })}{clipped(c, hairD, <g>{Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${f1(C.x - R + i * R * 0.33)},${f1(C.y - R * 1.05)} q${f1(-6 + i * 2)},${f1(R * 0.8)} ${f1(i * 3 - 10)},${f1(R * 1.7)}`} stroke="#9db3c2" strokeWidth={1.4} fill="none" opacity={0.7} />)}</g>)}</g>);

  // face features
  const fx = (u: number, v: number, depth = 1) => facePoint(hd, P, u, v, depth);
  const rollAng = (Math.atan2(P(add3(hd.c, hd.right)).y - C.y, P(add3(hd.c, hd.right)).x - C.x) * 180) / Math.PI;
  const eyeOpen = clamp(pose.eyes, 0, 1.5);
  const eyes: React.ReactNode[] = [];
  const faceN: React.ReactNode[] = [];
  [-1, 1].forEach((sd) => {
    const e = fx(sd * 0.45, -0.03);
    if (e.vis < 0.06) return;
    const sx = e.fore * (R / 41), ew = 12.5 * sx, eh = Math.max(0.7, 6.4 * eyeOpen) * (R / 41);
    const glowc = mix('#3a8cac', PAL.aqua, clamp(pose.c1));
    eyes.push(
      <g key={sd} transform={`translate(${f1(e.x)} ${f1(e.y)}) rotate(${f1(rollAng)})`}>
        {pose.c1 > 0.2 && <circle r={22 * (R / 41)} fill={PAL.aqua} opacity={0.12 + 0.16 * pose.c1} />}
        <path d={`M${-ew * sx * 0 - ew},${f1(1)} Q0,${f1(-eh * 2.2)} ${ew},1 Q0,${f1(eh * 1.5)} ${-ew},1 Z`} fill="#f1f6f4" stroke="#2a1713" strokeWidth={1.6} />
        <clipPath id={`${c.prefix}eye${sd}`}><path d={`M${-ew},1 Q0,${f1(-eh * 2.2)} ${ew},1 Q0,${f1(eh * 1.5)} ${-ew},1 Z`} /></clipPath>
        <g clipPath={`url(#${c.prefix}eye${sd})`}>
          <circle cx={f1(pose.look * 4 * sx)} cy={0} r={f1(Math.max(2.4, 6.2 * (R / 41)))} fill={glowc} stroke="#103848" strokeWidth={1.3} />
          <circle cx={f1(pose.look * 4 * sx)} cy={0} r={f1(2.6 * (R / 41))} fill="#06151c" />
          <circle cx={f1(pose.look * 4 * sx - 2)} cy={-2} r={1.6} fill="#fff" />
        </g>
        <path d={`M${-ew - 1},1 Q0,${f1(-eh * 2.4 - 1.5)} ${ew + 1},1`} fill="none" stroke="#25120f" strokeWidth={2.6} strokeLinecap="round" />
        {/* eye socket crease */}
        <path d={`M${-ew},${f1(-eh * 2.3 - 3)} Q0,${f1(-eh * 2.9 - 5)} ${ew},${f1(-eh * 2.2 - 2)}`} fill="none" stroke="#7b4a3b" strokeWidth={1.6} opacity={0.6} />
      </g>
    );
    // brow
    const bIn = fx(sd * 0.14, -0.2 + (-pose.brow) * 0.0 - pose.brow * -0.14 - 0.0);
    const bOut = fx(sd * 0.78, -0.26 - pose.brow * 0.1);
    const bMid = fx(sd * 0.46, -0.31 - pose.brow * 0.05 * 0 + (pose.brow < 0 ? 0.0 : -0.06 * pose.brow));
    if (bIn.vis > 0.02 && bOut.vis > 0.0) {
      const th = 5.6 * Math.max(0.5, e.fore) * (R / 41);
      faceN.push(<path key={`br${sd}`} d={smoothPath([{ x: bIn.x, y: bIn.y + th * 0.3 }, { x: bMid.x, y: bMid.y - th * 0.2 }, { x: bOut.x, y: bOut.y + th * 0.1 }, { x: bOut.x, y: bOut.y + th * 1.1 }, { x: bMid.x, y: bMid.y + th * 0.9 }, { x: bIn.x, y: bIn.y + th * 1.5 }], true, 1)} fill={PAL.beard} stroke="#44566a" strokeWidth={1.4} />);
    }
  });
  // nose
  {
    const br = fx(0, -0.12, 1.0), tip = fx(0, 0.2, 1.26), aL = fx(-0.17, 0.16, 1.04), aR = fx(0.17, 0.16, 1.04), nb = fx(0, 0.26, 1.08);
    if (br.vis > -0.05 || tip.face > 0.0) faceN.unshift(
      <g key="nose">{shaded(c, smoothPath([{ x: br.x, y: br.y }, { x: aR.x, y: aR.y - 2 }, { x: nb.x + (aR.x - nb.x) * 0.4, y: nb.y + 3 }, { x: tip.x, y: tip.y + 2 }, { x: nb.x + (aL.x - nb.x) * 0.4, y: nb.y + 3 }, { x: aL.x, y: aL.y - 2 }], true, 1), skin, { k: 3, lw: 1.8 })}
        <path d={`M${f1(tip.x - 5)},${f1(tip.y + 1)} q5,4 10,0`} stroke="#4a2218" strokeWidth={1.6} fill="none" /></g>
    );
  }
  // mouth
  {
    const m = fx(0, 0.58, 1.0);
    if (m.vis > 0.08) {
      const mw = 14 * m.fore * (R / 41), mo = pose.mouth * 11 * (R / 41), sm = pose.smile * 5 * (R / 41);
      faceN.push(<g key="mouth" transform={`translate(${f1(m.x)} ${f1(m.y)}) rotate(${f1(rollAng)})`}>
        {mo > 0.8 && <path d={`M${-mw},${f1(-sm)} Q0,${f1(mo * 0.6 - sm)} ${mw},${f1(-sm)} Q0,${f1(mo * 2 - sm * 0.5)} ${-mw},${f1(-sm)} Z`} fill="#40110f" stroke="#1d0807" strokeWidth={1.5} />}
        <path d={`M${-mw},${f1(-sm)} Q0,${f1(2 + sm * 0.4)} ${mw},${f1(-sm)}`} stroke="#2a0e0b" strokeWidth={2} fill="none" strokeLinecap="round" />
      </g>);
    }
  }
  if (faceFront > -0.35) H.add(1, <g>{faceN}{eyes}</g>);

  // beard: jaw mass + flowing braided locks
  const B = new Layers();
  {
    const up: Pt[] = [], lo: Pt[] = [];
    for (let th = -112; th <= 112; th += 14) {
      const a = Math.cos(th * DEG);
      up.push(to2(P(sphereAt(hd, th, -0.44 + 0.34 * (1 - a), 1.06))));
      lo.push(to2(P(sphereAt(hd, th, -0.95 - 0.32 * a, 1.12))));
    }
    const bd = smoothPath([...up, ...lo.reverse()], true, 0.9);
    // mouth cut-out is implied by the moustache above
    B.add(1.6, shaded(c, bd, beardM, { k: 6, lw: 2.2 }));
    // moustache
    [-1, 1].forEach((sd) => {
      const a = fx(sd * 0.06, 0.4, 1.12), b = fx(sd * 0.55, 0.52, 1.02), cc = fx(sd * 0.82, 0.64, 0.9);
      if (a.vis > -0.1 && b.vis > -0.1) B.add(1.9, shaded(c, ribbon([{ x: a.x, y: a.y }, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 3 }, { x: b.x, y: b.y + 3 }, { x: cc.x, y: cc.y + 8 }], [5.5, 6, 4.2, 1.4], { tip: true }), beardM, { k: 3, lw: 1.6 }));
    });
    const lockSpec = [{ th: 0, w: 15, len: 9, lat: -1.08 }, { th: 32, w: 11, len: 7, lat: -0.98 }, { th: -32, w: 11, len: 7, lat: -0.98 }, { th: 62, w: 8, len: 5, lat: -0.8 }, { th: -62, w: 8, len: 5, lat: -0.8 }];
    lockSpec.forEach((l, k) => {
      const pts: V3[] = [];
      for (let i = 0; i < l.len; i++) {
        const Jh = i === 0 ? J : solveH(s.poseAt(i * 2.2), DIMS);
        const an = sphereAt(Jh.head, l.th, l.lat, 1.08);
        const fall = add3(V(0, i * 21, 0), add3(mul3(Jh.chestFrame.fwd, i * 2.6 + 2), mul3(Jh.chestFrame.right, Math.sin(frame * 0.08 + i * 0.8 + k * 1.7) * i * 1.5)));
        pts.push(add3(an, fall));
      }
      const ws = pts.map((_, i) => l.w * (1 - (i / l.len) * 0.72) * (i === l.len - 1 ? 0.25 : 1));
      const d = chainPath(P, pts, ws, true);
      const mid = pts.map((p) => to2(P(p)));
      B.add(2.2 + k * 0.01, <g>{shaded(c, d, beardM, { k: 4, lw: 1.8 })}
        {k === 0 && <path d={'M' + mid.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' L')} stroke="#8ea6b5" strokeWidth={2.4} strokeDasharray="5 5" fill="none" opacity={0.8} />}
        {k === 0 && <circle cx={mid[5].x} cy={mid[5].y} r={6} fill={PAL.gold} stroke="#4b2f10" strokeWidth={1.6} />}
      </g>);
    });
  }

  // crown: coral-and-gold circlet with a pearl
  {
    const bands: { d: string; z: number }[] = [];
    for (let th = -180; th < 180; th += 15) bands.push(bandSegment(hd, P, th, th + 15.5, 0.5, 0.7, 1.08));
    bands.forEach((b) => H.add((b.z - C.z) * 0.1 + 0.8, shaded(c, b.d, gold, { k: 3, lw: 1.6, noRim: false })));
    for (let th = -180; th < 180; th += 30) {
      const tall = Math.abs(((th + 540) % 360) - 180) < 1 ? 1.0 : th % 60 === 0 ? 0.8 : 0.62;
      const a = P(sphereAt(hd, th - 7, 0.6, 1.08)), b = P(sphereAt(hd, th + 7, 0.6, 1.08)), tipp = P(sphereAt(hd, th, 0.95 + tall * 0.0, 1.0 + 0.55 * tall));
      void tipp;
      const tp = P(add3(sphereAt(hd, th, 0.62, 1.1), mul3(hd.up, R * (0.5 + 0.5 * tall))));
      H.add((tp.z - C.z) * 0.1 + 0.85, shaded(c, poly([{ x: a.x, y: a.y }, { x: tp.x, y: tp.y }, { x: b.x, y: b.y }]), th % 60 === 0 ? mat(PAL.coral, L, { line: '#561511' }) : gold, { k: 3, lw: 1.5 }));
    }
    const pf = P(sphereAt(hd, 0, 0.6, 1.1));
    if (pf.z - C.z > 0) H.add(2.5, <g><circle cx={pf.x} cy={pf.y} r={6} fill={PAL.pearl} stroke="#6f5a2a" strokeWidth={1.6} /><circle cx={pf.x - 1.5} cy={pf.y - 2} r={1.8} fill="#fff" /></g>);
  }
  lay.add(headZ + 6, <g>{H.render()}</g>);
  lay.add(faceFront > -0.2 ? headZ + 6.5 : z(J.neckBase) - 8, <g>{B.render()}</g>);
  sock.push({ id: 'eyes', kind: 'face', x: C.x, y: C.y - 2 });
  sock.push({ id: 'head-top', kind: 'effect', x: C.x, y: C.y - R * 1.7 });

  // ---------- rig overlay ----------
  const bone = (a: V3, b: V3, col: string) => <line x1={P(a).x} y1={P(a).y} x2={P(b).x} y2={P(b).y} stroke={col} strokeWidth={4} strokeLinecap="round" />;
  const rig = (
    <g opacity={0.95}>
      {bone(J.pelvis, J.neckBase, '#ffd24a')}{bone(J.neckBase, J.head.c, '#ffd24a')}
      {bone(J.hipL, J.kneeL, '#7dff9a')}{bone(J.kneeL, J.ankleL, '#7dff9a')}{bone(J.hipR, J.kneeR, '#7dff9a')}{bone(J.kneeR, J.ankleR, '#7dff9a')}
      {bone(J.shL, elL, '#6fd8ff')}{bone(elL, handL, '#6fd8ff')}{bone(J.shR, J.elR, '#6fd8ff')}{bone(J.elR, J.handR, '#6fd8ff')}
      {bone(J.shL, J.shR, '#ffd24a')}{bone(J.hipL, J.hipR, '#ffd24a')}
      {[J.pelvis, J.neckBase, J.kneeL, J.kneeR, J.ankleL, J.ankleR, J.shL, J.shR, elL, J.elR, handL, J.handR, J.head.c].map((p, i) => <circle key={i} cx={P(p).x} cy={P(p).y} r={6} fill="#fff" stroke="#111" strokeWidth={2} />)}
    </g>
  );
  void lerp; void dark; void lite; void rgrad; void Ctx;
  return { back: null, body: <g>{lay.render()}</g>, front: null, rig, sockets: sock, shadow: { rx: 120, ry: 15, cx: P(J.pelvis).x * 0.6 } };
}
export type { HJoints, Mat };
