// KRAKEN — procedural colossal cephalopod: bullet-shaped mantle with fins and bioluminescence, expressive amber eyes with
// lids, horned beak, and eight independently articulated tentacles with suckers, ridges, chromatophores and scars.
import React from 'react';
import { DEG, clamp, hash, lerp } from '../../../../core/math';
import { V3, V, add3, mul3, rotX, rotY, rotZ, sub3 } from '../../rig/vec3';
import { Ctx, Layers, Pt, capsule, clipped, f1, mat, mix, poly, rgrad, ribbon, shaded, smoothPath, to2 } from '../../rig/paint';
import { bellyNormals, tentaclePoints } from '../../rig/tentacle';
import type { DrawResult, DrawState } from '../factory';
import type { Socket } from '../types';
import { AZ, GIANT_LAG, KPose, KR, NT } from './rig';

export const PAL = { mantle: '#6a2c56', head: '#85405f', tent: '#7c3459', belly: '#e6b8aa', cupIn: '#7a3a4c', amber: '#ffcf55', glow: '#5ff2e0', beak: '#2a1420', scar: '#f1d2c4' };

/** projected silhouette ellipse of an ellipsoid with the given 3D semi-axis vectors */
function ellipsoidPts(c: Ctx, ctr: V3, ax: V3, ay: V3, az: V3, up: V3, taper = 0, steps = 44): Pt[] {
  const lin = (v: V3) => c.proj(v);
  const a = lin(ax), b = lin(ay), d = lin(az);
  const sxx = a.x * a.x + b.x * b.x + d.x * d.x, syy = a.y * a.y + b.y * b.y + d.y * d.y, sxy = a.x * a.y + b.x * b.y + d.x * d.y;
  const tr = sxx + syy, df = (sxx - syy) / 2, root = Math.sqrt(df * df + sxy * sxy);
  const l1 = tr / 2 + root, l2 = Math.max(0, tr / 2 - root), th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const s1 = Math.sqrt(l1), s2 = Math.sqrt(l2);
  const C = c.proj(ctr);
  const ud = lin(up); const ul = Math.hypot(ud.x, ud.y) || 1;
  const pts: Pt[] = [];
  for (let i = 0; i < steps; i++) {
    const ph = (i / steps) * Math.PI * 2;
    let x = s1 * Math.cos(ph) * Math.cos(th) - s2 * Math.sin(ph) * Math.sin(th), y = s1 * Math.cos(ph) * Math.sin(th) + s2 * Math.sin(ph) * Math.cos(th);
    const cosA = (x * ud.x + y * ud.y) / ((Math.hypot(x, y) || 1) * ul);
    const k = 1 + taper * Math.pow(Math.max(0, cosA), 2.6);
    x *= k; y *= k;
    pts.push({ x: C.x + x, y: C.y + y });
  }
  return pts;
}

export function draw(s: DrawState<KPose>): DrawResult {
  const { c, pose, L, frame, damage: dmg } = s;
  const P = c.proj;
  const lay = new Layers();
  const back: React.ReactNode[] = [];
  const sock: Socket[] = [];
  const z = (v: V3) => P(v).z;
  const rot = (v: V3) => rotY(rotZ(rotX(v, -pose.tilt), pose.roll), pose.bya);
  const Rr = rot(V(1, 0, 0)), Uu = rot(V(0, -1, 0)), Ff = rot(V(0, 0, 1));
  const B = V(pose.bx, -330 + pose.by, pose.bz);
  const sq = clamp(pose.sq), br = pose.breathe;
  const skinM = mat(mix(PAL.mantle, '#4a4252', dmg * 0.25), L, { shade: '#2a1030', hi: '#b0618a', line: '#1a0818' });
  const headM = mat(PAL.head, L, { shade: '#3a1636', hi: '#c27a9a', line: '#1a0818' });
  const tentM = mat(mix(PAL.tent, '#4a4252', dmg * 0.2), L, { shade: '#33122d', hi: '#c0708f', line: '#1a0818' });
  const glowK = clamp(pose.glow) * (1 - dmg * 0.6);

  // ---------- mantle ----------
  const M = add3(add3(B, mul3(Uu, 205)), mul3(Ff, -34));
  const rx = 156 * (1 - 0.2 * sq + 0.03 * br), rz = 150 * (1 - 0.2 * sq + 0.03 * br), ry = 272 * (1 + 0.05 * sq + 0.025 * br);
  const ax = mul3(Rr, rx), az = mul3(Ff, rz), ay = mul3(Uu, ry);
  const ell = (th: number, ph: number) => add3(M, add3(add3(mul3(Rr, rx * Math.sin(th) * Math.cos(ph)), mul3(Ff, rz * Math.sin(th) * Math.sin(ph))), mul3(Uu, ry * Math.cos(th))));
  const nrm = (th: number, ph: number) => add3(add3(mul3(Rr, Math.sin(th) * Math.cos(ph)), mul3(Ff, Math.sin(th) * Math.sin(ph))), mul3(Uu, Math.cos(th)));
  {
    const outline = smoothPath(ellipsoidPts(c, M, ax, az, ay, Uu, 0.2), true, 1);
    const dec: React.ReactNode[] = [];
    const vis = (th: number, ph: number) => P(nrm(th, ph)).z;
    // meridians + parallels (surface form lines)
    for (let k = 0; k < 14; k++) {
      const ph = (k / 14) * Math.PI * 2;
      let seg: Pt[] = [];
      const flush = () => { if (seg.length > 1) dec.push(<path key={`m${k}${dec.length}`} d={smoothPath(seg, false)} stroke="#2a0f2c" strokeWidth={2.4} fill="none" opacity={0.42} />); seg = []; };
      for (let j = 0; j <= 16; j++) { const th = 0.12 + (j / 16) * (Math.PI - 0.5); if (vis(th, ph) > 0.05) seg.push(to2(P(ell(th, ph)))); else flush(); }
      flush();
    }
    for (const th of [0.9, 1.35, 1.8, 2.2]) {
      let seg: Pt[] = [];
      const flush = () => { if (seg.length > 1) dec.push(<path key={`p${th}${dec.length}`} d={smoothPath(seg, false)} stroke="#2a0f2c" strokeWidth={2} fill="none" opacity={0.3} />); seg = []; };
      for (let j = 0; j <= 28; j++) { const ph = (j / 28) * Math.PI * 2; if (vis(th, ph) > 0.05) seg.push(to2(P(ell(th, ph)))); else flush(); }
      flush();
    }
    // chromatophore mottling
    for (let i = 0; i < 120; i++) {
      const th = 0.2 + hash(i * 3 + 1) * 2.5, ph = hash(i * 3 + 2) * Math.PI * 2, v = vis(th, ph);
      if (v < 0.06) continue;
      const q = to2(P(ell(th, ph))), r = (4 + hash(i * 7) * 12) * (0.5 + 0.5 * v);
      const pulse = 0.5 + 0.5 * Math.sin(frame * 0.05 + i);
      dec.push(<ellipse key={`s${i}`} cx={q.x} cy={q.y} rx={r} ry={r * 0.8} fill={i % 3 === 0 ? '#c9719b' : i % 3 === 1 ? '#3a1636' : '#9a4a78'} opacity={0.22 + 0.2 * pulse * (i % 3 === 0 ? 1 : 0.4)} />);
    }
    // dorsal banding
    for (let k = 0; k < 6; k++) { const th = 0.5 + k * 0.38; let seg: Pt[] = []; for (let j = 0; j <= 12; j++) { const ph = -Math.PI / 2 + (j / 12 - 0.5) * 1.5; if (vis(th, ph) > 0.04) seg.push(to2(P(ell(th, ph)))); } if (seg.length > 1) dec.push(<path key={`bd${k}`} d={smoothPath(seg, false)} stroke="#25102a" strokeWidth={9} fill="none" opacity={0.28} strokeLinecap="round" />); }
    // bioluminescent spots
    const glowSpots: React.ReactNode[] = [];
    for (let i = 0; i < 34; i++) {
      const th = 0.4 + hash(i * 5 + 11) * 2.1, ph = (Math.floor(hash(i * 5 + 12) * 12) / 12) * Math.PI * 2 + 0.2;
      const v = vis(th, ph); if (v < 0.08) continue;
      const q = to2(P(ell(th, ph))); const [gd, gf] = rgrad(c, [[0, '#d8fff8', 1], [0.35, PAL.glow, 0.85], [1, PAL.glow, 0]], { cx: q.x, cy: q.y, r: 13 });
      glowSpots.push(<g key={`g${i}`}>{gd}<circle cx={q.x} cy={q.y} r={13} fill={gf} opacity={glowK * (0.55 + 0.45 * Math.sin(frame * 0.06 + i * 1.7))} /></g>);
    }
    // scars
    for (let i = 0; i < 2 + Math.ceil(dmg * 6); i++) { const th = 0.7 + hash(i + 40) * 1.4, ph = hash(i + 50) * 6.28; if (vis(th, ph) < 0.1) continue; const q = to2(P(ell(th, ph))); dec.push(<path key={`sc${i}`} d={`M${f1(q.x)},${f1(q.y)} q18,10 34,${4 + i * 3} M${f1(q.x + 6)},${f1(q.y + 8)} q16,8 30,4`} stroke={PAL.scar} strokeWidth={2.4} fill="none" opacity={0.55} strokeLinecap="round" />); }
    // fins
    [-1, 1].forEach((sd) => {
      const b1 = ell(0.5, sd > 0 ? 0 : Math.PI), b2 = ell(1.55, sd > 0 ? 0 : Math.PI), tp = add3(add3(M, mul3(Rr, sd * (rx + 150))), mul3(Uu, 90));
      const mid = add3(add3(M, mul3(Rr, sd * (rx + 60))), mul3(Uu, 130));
      const fd = smoothPath([to2(P(b1)), to2(P(mid)), to2(P(tp)), to2(P(add3(tp, mul3(Uu, -90)))), to2(P(b2))], true, 0.9);
      lay.add(z(tp) - 1, <g>{shaded(c, fd, mat('#8c4466', L, { shade: '#3a1636', hi: '#d28bae', line: '#1a0818' }), { k: 8, lw: 2.4 })}
        {clipped(c, fd, <g>{[0.2, 0.4, 0.6, 0.8].map((u) => <path key={u} d={`M${f1(to2(P(b1)).x * (1 - u) + to2(P(tp)).x * u)},${f1(to2(P(b1)).y * (1 - u) + to2(P(tp)).y * u)} L${f1(to2(P(b2)).x)},${f1(to2(P(b2)).y)}`} stroke="#3a1636" strokeWidth={1.6} opacity={0.5} />)}</g>)}</g>);
    });
    lay.add(z(M), <g>{shaded(c, outline, skinM, { k: 26, hk: 12, rk: 10, lw: 3.4 })}{clipped(c, outline, <g>{dec}{glowSpots}</g>)}</g>);
    sock.push({ id: 'mantle-top', kind: 'effect', x: P(add3(M, mul3(Uu, ry))).x, y: P(add3(M, mul3(Uu, ry))).y });
  }

  // ---------- head ----------
  const hd = B, HR = 150;
  const headOutline = smoothPath(ellipsoidPts(c, hd, mul3(Rr, HR), mul3(Uu, 126), mul3(Ff, HR), Uu, 0), true, 1);
  const headZ = z(hd) + 0.6;
  {
    const dec: React.ReactNode[] = [];
    for (let i = 0; i < 40; i++) { const th = 0.3 + hash(i + 80) * 2.4, ph = hash(i + 90) * 6.28; const n = add3(add3(mul3(Rr, Math.sin(th) * Math.cos(ph)), mul3(Ff, Math.sin(th) * Math.sin(ph))), mul3(Uu, Math.cos(th)));
      const v = P(n).z; if (v < 0.08) continue; const q = P(add3(hd, add3(add3(mul3(Rr, HR * Math.sin(th) * Math.cos(ph)), mul3(Ff, HR * Math.sin(th) * Math.sin(ph))), mul3(Uu, 126 * Math.cos(th))))); dec.push(<ellipse key={i} cx={q.x} cy={q.y} rx={5 + hash(i) * 9} ry={4 + hash(i) * 6} fill={i % 2 ? '#3a1636' : '#c27a9a'} opacity={0.28} />); }
    lay.add(headZ, <g>{shaded(c, headOutline, headM, { k: 22, hk: 10, lw: 3.2 })}{clipped(c, headOutline, <g>{dec}</g>)}</g>);
  }

  // ---------- eyes ----------
  const eyeOpen = clamp(pose.eyes, 0, 1.5);
  [-1, 1].forEach((sd) => {
    const dir = add3(add3(mul3(Rr, sd * 0.86), mul3(Ff, 0.42)), mul3(Uu, 0.14));
    const pos = add3(hd, mul3(dir, HR * 1.04));
    const vz = P(dir).z;
    if (vz < -0.12) return;
    const q = P(pos), sx = Math.max(0.28, vz);
    const rollA = (Math.atan2(P(Rr).y, P(Rr).x) * 180) / Math.PI;
    const lu = clamp(46 - (eyeOpen / 1.4) * 94, -60, 52);
    const tilt = (sd * pose.brow * 22);
    const id = c.id();
    const [gd, gf] = rgrad(c, [[0, '#fff3b0', 1], [0.45, PAL.amber, 1], [1, '#c6701c', 1]], { cx: -8, cy: -8, r: 52 });
    const pupilH = 6 + pose.pupil * 36, pupilW = 40 - pose.pupil * 14;
    lay.add(headZ + 1 + vz, <g transform={`translate(${f1(q.x)} ${f1(q.y)}) rotate(${f1(rollA)})`}>
      <ellipse rx={74 * sx} ry={70} fill={mix(PAL.head, '#2a0f2c', 0.2)} stroke="#1a0818" strokeWidth={3} />
      {[0, 1, 2].map((i) => <path key={i} d={`M${f1(-66 * sx)},${f1(-10 + i * 18)} q${f1(66 * sx)},${f1(-30)} ${f1(132 * sx)},0`} stroke="#3a1636" strokeWidth={2.4} fill="none" opacity={0.5} />)}
      {gd}
      <clipPath id={id}><ellipse rx={50 * sx} ry={50} /></clipPath>
      <ellipse rx={50 * sx} ry={50} fill={gf} stroke="#5a2a10" strokeWidth={2.4} />
      <g clipPath={`url(#${id})`}>
        <ellipse cx={pose.look * 12 * sx} cy={0} rx={pupilW * sx} ry={pupilH * 0.5} fill="#0b0408" />
        <ellipse cx={pose.look * 12 * sx} cy={0} rx={pupilW * sx} ry={pupilH * 0.5} fill="none" stroke="#7a3a08" strokeWidth={3} />
        {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M0,0 L${f1(Math.cos(i * 0.45) * 50 * sx)},${f1(Math.sin(i * 0.45) * 50)}`} stroke="#a85a14" strokeWidth={1} opacity={0.35} />)}
        <ellipse cx={-17 * sx} cy={-20} rx={9 * sx} ry={6} fill="#fff" opacity={0.85} />
        {/* eyelid */}
        <g transform={`rotate(${f1(tilt)})`}><rect x={-70} y={-80} width={140} height={80 + lu} fill={mix(PAL.head, '#1a0818', 0.15)} stroke="#1a0818" strokeWidth={3} /></g>
        <rect x={-70} y={46 - clamp(1.1 - eyeOpen, 0, 0.5) * 40} width={140} height={60} fill={mix(PAL.head, '#1a0818', 0.15)} />
      </g>
      <ellipse rx={50 * sx} ry={50} fill="none" stroke="#1a0818" strokeWidth={3} />
      <ellipse rx={64 * sx} ry={60} fill="none" stroke={PAL.amber} strokeWidth={4} opacity={0.15 + 0.3 * glowK} />
    </g>);
    sock.push({ id: sd < 0 ? 'eye-r' : 'eye-l', kind: 'face', x: q.x, y: q.y });
  });

  // ---------- beak ----------
  {
    const bp = add3(add3(hd, mul3(Ff, 70)), mul3(Uu, -118));
    const q = P(bp), fz = P(Ff).z;
    if (fz > -0.25) {
      const j = clamp(pose.jaw) * 60, sxk = 0.55 + 0.45 * Math.max(0, fz);
      lay.add(headZ + 3, <g transform={`translate(${f1(q.x)} ${f1(q.y)}) scale(${f1(sxk)} 1)`} opacity={clamp((fz + 0.25) * 3)}>
        <path d={`M-30,${14 + j * 0.4} Q0,${62 + j} 30,${14 + j * 0.4} L16,${6 + j * 0.3} L-16,${6 + j * 0.3} Z`} fill={PAL.beak} stroke="#0a0408" strokeWidth={2.4} />
        <path d={`M-34,-12 Q-40,22 0,${56} Q36,24 34,-12 L18,-22 L-18,-22 Z`} fill="#3a1c2a" stroke="#0a0408" strokeWidth={2.6} transform={`translate(0 ${-j * 0.2})`} />
        <path d={`M-18,-8 Q-6,26 0,46`} stroke="#b0764a" strokeWidth={2.4} fill="none" opacity={0.7} transform={`translate(0 ${-j * 0.2})`} />
      </g>);
      sock.push({ id: 'beak', kind: 'effect', x: q.x, y: q.y + 30 });
    }
  }
  const fun = add3(add3(hd, mul3(Rr, 90)), add3(mul3(Uu, -90), mul3(Ff, -50)));
  sock.push({ id: 'funnel', kind: 'effect', x: P(fun).x, y: P(fun).y });

  // ---------- tentacles ----------
  for (let i = 0; i < NT; i++) {
    const g = (k: string) => pose[`t${i}${k}`] ?? 0;
    const lagged = (k: string) => lerp(g(k), s.poseAt(GIANT_LAG)[`t${i}${k}`] ?? g(k), 0.4);
    const az = AZ(i) + pose.bya;
    const root = add3(hd, rotY(V(Math.cos(AZ(i) * DEG) * KR.rootR, 78, Math.sin(AZ(i) * DEG) * KR.rootR), pose.bya));
    const tgt = rotY(V(lagged('x'), lagged('y'), lagged('z')), pose.bya);
    const pts = tentaclePoints(root, { n: KR.n, len: KR.len }, { az, p0: g('p'), curl: g('c'), wave: g('w'), speed: g('s') || 1, phase: i * 1.9, target: tgt, f: clamp(g('f')) }, frame);
    const nrms = bellyNormals(pts, az);
    const p2 = pts.map((p) => to2(P(p)));
    const ws = pts.map((_, j) => 38 * Math.pow(1 - j / KR.n, 0.85) + 3.4);
    const d = ribbon(p2, ws, { tip: true });
    const dec: React.ReactNode[] = [];
    // ridges
    for (let j = 1; j < KR.n; j++) { const a = p2[j - 1], b = p2[j + 1] ?? p2[j]; const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; const nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l; dec.push(<path key={`r${j}`} d={`M${f1(p2[j].x - nx * ws[j])},${f1(p2[j].y - ny * ws[j])} Q${f1(p2[j].x + ny * 4)},${f1(p2[j].y - nx * 4)} ${f1(p2[j].x + nx * ws[j])},${f1(p2[j].y + ny * ws[j])}`} stroke="#2a0f2c" strokeWidth={2} fill="none" opacity={0.28} />); }
    // chromatophores
    for (let k = 0; k < 18; k++) { const j = 1 + Math.floor(hash(i * 40 + k) * (KR.n - 2)), off = (hash(i * 40 + k + 90) - 0.5) * 1.3; const a = p2[j - 1], b = p2[j + 1]; const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; dec.push(<circle key={`c${k}`} cx={f1(p2[j].x - ((b.y - a.y) / l) * ws[j] * off)} cy={f1(p2[j].y + ((b.x - a.x) / l) * ws[j] * off)} r={f1((2 + hash(k + i) * 5) * (ws[j] / 30 + 0.3))} fill={k % 3 ? '#c9719b' : '#2a0f2c'} opacity={0.35} />); }
    // suckers
    for (let j = 2; j < KR.n - 1; j++) {
      const n3 = nrms[j], vz = P(n3).z; if (vz < 0.12) continue;
      const w = ws[j];
      const cp = P(add3(pts[j], mul3(n3, w * 0.55)));
      const a = p2[j - 1], b = p2[j + 1]; const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      dec.push(<g key={`u${j}`} transform={`translate(${f1(cp.x)} ${f1(cp.y)}) rotate(${f1(ang)})`}><ellipse rx={w * 0.52} ry={w * 0.46 * Math.max(0.35, vz)} fill={PAL.belly} stroke="#4a1f36" strokeWidth={1.6} /><ellipse rx={w * 0.3} ry={w * 0.26 * Math.max(0.35, vz)} fill={PAL.cupIn} /></g>);
    }
    if (dmg > 0.2 && i % 2 === 0) dec.push(<path key="sc" d={`M${f1(p2[4].x - 14)},${f1(p2[4].y)} l26,10 M${f1(p2[5].x - 10)},${f1(p2[5].y + 6)} l22,8`} stroke={PAL.scar} strokeWidth={2.4} opacity={0.6} />);
    const tipZ = P(pts[pts.length - 1]).z;
    const mz = pts.reduce((acc, p) => acc + P(p).z, 0) / pts.length;
    lay.add(lerp(mz, tipZ, 0.3) + (i % 2) * 0.01, <g>{shaded(c, d, tentM, { k: 14, hk: 6, rk: 6, lw: 3 })}{clipped(c, d, <g>{dec}</g>)}</g>);
    const tip = to2(P(pts[pts.length - 1]));
    sock.push({ id: `tip-${i}`, kind: 'weapon-contact', x: tip.x, y: tip.y });
    sock.push({ id: `ground-${i}`, kind: 'ground', x: tip.x, y: 0 });
    // water ripple where a planted tip meets the surface
    const ty = pts[pts.length - 1].y;
    if (ty > -60 && g('f') > 0.5) {
      const ph = ((frame * 0.9 + i * 17) % 60) / 60;
      back.push(<g key={`rp${i}`}><ellipse cx={tip.x} cy={2} rx={30 + ph * 90} ry={(30 + ph * 90) * 0.2} fill="none" stroke="#bff3f4" strokeWidth={3 * (1 - ph)} opacity={(1 - ph) * 0.6} />
        <ellipse cx={tip.x} cy={2} rx={22} ry={5} fill="#0a2a3a" opacity={0.35} /></g>);
    }
  }

  const rigLines = Array.from({ length: NT }, (_, i) => {
    const root = add3(hd, rotY(V(Math.cos(AZ(i) * DEG) * KR.rootR, 78, Math.sin(AZ(i) * DEG) * KR.rootR), pose.bya));
    const tgt = rotY(V(pose[`t${i}x`], pose[`t${i}y`], pose[`t${i}z`]), pose.bya);
    const pts = tentaclePoints(root, { n: KR.n, len: KR.len }, { az: AZ(i) + pose.bya, p0: pose[`t${i}p`], curl: pose[`t${i}c`], wave: pose[`t${i}w`], speed: pose[`t${i}s`] || 1, phase: i * 1.9, target: tgt, f: clamp(pose[`t${i}f`]) }, frame);
    return <g key={i}><path d={'M' + pts.map((p) => `${f1(P(p).x)},${f1(P(p).y)}`).join(' L')} stroke="#7dff9a" strokeWidth={4} fill="none" />{pts.map((p, j) => <circle key={j} cx={P(p).x} cy={P(p).y} r={j % 3 ? 3 : 6} fill="#fff" stroke="#111" strokeWidth={1.5} />)}
      <circle cx={P(tgt).x} cy={P(tgt).y} r={8} fill="none" stroke="#ff8bf2" strokeWidth={3} /></g>;
  });
  const rig = <g><line x1={P(hd).x} y1={P(hd).y} x2={P(M).x} y2={P(M).y} stroke="#ffd24a" strokeWidth={6} /><circle cx={P(hd).x} cy={P(hd).y} r={10} fill="#fff" stroke="#111" strokeWidth={2} />{rigLines}</g>;
  void capsule; void poly; void sub3;
  return { back, body: <g>{lay.render()}</g>, rig, sockets: sock, shadow: { rx: 520, ry: 60, cx: 0 } };
}
