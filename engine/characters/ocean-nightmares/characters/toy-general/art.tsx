// TOY GENERAL — procedural clockwork commander: painted porcelain face, waxed moustache, plumed shako, engraved brass
// cuirass over a lacquered red coat, ball-and-cog joints, wind-up key and miniature saber.
import React from 'react';
import { DEG, clamp, noise1 } from '../../../../core/math';
import { V3, V, add3, sub3, mul3, norm3, rotY, dirFrom, lerp3 } from '../../rig/vec3';
import { Layers, Pt, capsule, clipped, f1, mat, mix, poly, ribbon, shaded, smoothPath, to2 } from '../../rig/paint';
import { HPose, TorsoRow, facePoint, solveH, surf, torsoSections } from '../../rig/humanoid';
import { axisFrame, capPath, chainPath, limb, offhandIK, sectionAt, torsoPath } from '../../rig/humanoidArt';
import type { DrawResult, DrawState } from '../factory';
import type { Socket } from '../types';
import { DIMS, SWORD } from './rig';

const ROWS: TorsoRow[] = [{ t: 0, w: 31, d: 26 }, { t: 0.3, w: 35, d: 29 }, { t: 0.7, w: 41, d: 31 }, { t: 0.92, w: 43, d: 27 }, { t: 1, w: 30, d: 21 }];
export const PAL = { coat: '#b3283a', coatD: '#6e1424', brass: '#dbab45', navy: '#1d2c5e', ivory: '#f2dcbc', boot: '#1b1519', steel: '#cfd9e2', white: '#f4efe6', cheek: '#e58a7c', plume: '#e23b4a' };

export function drawSword(c: DrawState<HPose>['c'], base: V3, axisIn: V3, roll: number, glow: number, damage: number) {
  const P = c.proj, L = c.L, ax = norm3(axisIn), F = axisFrame(ax, roll);
  const at = (s: number, lat = 0, dep = 0) => add3(add3(add3(base, mul3(ax, s)), mul3(F.a, lat)), mul3(F.b, dep));
  const pt = (v: V3) => to2(P(v));
  const steel = mat(mix(PAL.steel, '#7a7f86', damage * 0.4), L, { shade: '#6b7f98', hi: '#ffffff', line: '#1f2a3a' });
  const brass = mat(PAL.brass, L, { shade: '#8a5c1f', hi: '#fff0a8', line: '#4a2d10' });
  const parts: { z: number; n: React.ReactNode }[] = [];
  const bl = Array.from({ length: 9 }, (_, i) => at(34 + (i / 8) * (SWORD.len - 34) + 0, Math.sin(i / 8 * 2) * 1.5, 0));
  const ws = [8, 8.4, 8.4, 8, 7.6, 7, 6, 4.2, 1.2];
  parts.push({ z: P(bl[4]).z, n: <g>{shaded(c, ribbon(bl.map(pt), ws, { tip: true }), steel, { k: 3, lw: 1.8 })}
    <path d={'M' + bl.slice(0, 8).map((p) => { const q = pt(p); return `${f1(q.x)},${f1(q.y)}`; }).join(' L')} stroke="#7e92aa" strokeWidth={1.6} fill="none" opacity={0.85} />
    <path d={'M' + bl.slice(1, 7).map((p) => { const q = pt(at(0, 0, 0)); void q; const r = pt(p); return `${f1(r.x + 2)},${f1(r.y)}`; }).join(' L')} stroke="#fff" strokeWidth={1.2} strokeDasharray="4 6" fill="none" opacity={0.7} /></g> });
  parts.push({ z: P(at(26)).z + 0.1, n: shaded(c, capsule(pt(at(26, -22)), 4.2, pt(at(26, 22)), 4.2), brass, { k: 2.5, lw: 1.6 }) });
  const bow = Array.from({ length: 7 }, (_, i) => { const u = i / 6; return at(26 - u * 30, -20 + u * 14, Math.sin(u * Math.PI) * 12); });
  parts.push({ z: P(bow[3]).z + 0.2, n: <path d={ribbon(bow.map(pt), bow.map(() => 2.6))} fill={PAL.brass} stroke="#4a2d10" strokeWidth={1.2} /> });
  parts.push({ z: P(at(4)).z + 0.2, n: shaded(c, capsule(pt(at(-2)), 5.4, pt(at(22)), 4.6), mat('#2a1a16', L), { k: 2, lw: 1.4 }) });
  parts.push({ z: P(at(-6)).z + 0.2, n: shaded(c, capsule(pt(at(-8)), 6.6, pt(at(-4)), 6.6), brass, { k: 2.5, lw: 1.5 }) });
  if (glow > 0.05) { const g = pt(at(SWORD.len * 0.7)); parts.push({ z: P(at(120)).z + 1, n: <ellipse cx={g.x} cy={g.y} rx={20 + glow * 14} ry={20 + glow * 14} fill="#ffe08a" opacity={glow * 0.28} /> }); }
  parts.sort((a, b) => a.z - b.z);
  return { node: <g>{parts.map((p, i) => <React.Fragment key={i}>{p.n}</React.Fragment>)}</g>, tip: at(SWORD.len), hilt: at(14), butt: at(-8) };
}

export function draw(s: DrawState<HPose>): DrawResult {
  const { c, pose, L, frame, damage: dmg } = s;
  const P = c.proj;
  const J = solveH(pose, DIMS);
  const lay = new Layers();
  const sock: Socket[] = [];
  const z = (v: V3) => P(v).z;
  const sy = pose.yaw + pose.twist;
  const skin = mat(PAL.ivory, L, { shade: '#c79a78', hi: '#fffaf0', line: '#5a3426' });
  const coat = mat(mix(PAL.coat, '#4a3a3a', dmg * 0.25), L, { shade: PAL.coatD, hi: '#e8606b', line: '#3d0a14' });
  const navy = mat(PAL.navy, L, { hi: '#4a63b0', line: '#0a1030' });
  const brass = mat(PAL.brass, L, { shade: '#8a5c1f', hi: '#fff0a8', line: '#4a2d10' });
  const white = mat(PAL.white, L, { shade: '#b6b0ba', line: '#4a4458' });
  const boot = mat(PAL.boot, L, { hi: '#5a4a58', line: '#050305' });

  // weapon
  const axisLocal = norm3(rotY(dirFrom(pose.wp, pose.wa, -1), sy));
  let wBase: V3 = sub3(J.handR, mul3(axisLocal, SWORD.len * SWORD.grip));
  let axis = axisLocal;
  if (s.weapon === 'stowed') { wBase = add3(add3(J.hipL, mul3(J.hipFrame.right, 16)), mul3(J.hipFrame.fwd, -4)); axis = norm3(add3(add3(V(0, 1, 0), mul3(J.hipFrame.right, 0.3)), mul3(J.hipFrame.fwd, -0.9))); axis = norm3(add3(mul3(axis, -1), V(0, 0, 0))); axis = norm3(add3(mul3(J.hipFrame.right, 0.35), add3(V(0, 0.3, 0), mul3(J.hipFrame.fwd, -0.9)))); }
  let handL = J.handL, elL = J.elL, wrL = J.wrL;
  if (s.weapon === 'drawn' && pose.c2 > 0.02) { const r = offhandIK(J, DIMS, 'L', add3(wBase, mul3(axis, SWORD.len * 0.2)), clamp(pose.c2)); handL = r.hand; elL = r.el; wrL = r.wr; }

  // legs: navy trousers, white stripe, black boots, ball-and-cog knee
  const cog = (p: Pt, r: number, rot: number) => {
    const pts: Pt[] = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + rot, rr = i % 2 ? r * 0.78 : r; pts.push({ x: p.x + Math.cos(a) * rr, y: p.y + Math.sin(a) * rr }); }
    return <g>{shaded(c, poly(pts), brass, { k: 2, lw: 1.4 })}<circle cx={p.x} cy={p.y} r={r * 0.3} fill="#3a2a14" /></g>;
  };
  (['L', 'R'] as const).forEach((side) => {
    const hip = side === 'L' ? J.hipL : J.hipR, knee = side === 'L' ? J.kneeL : J.kneeR, ank = side === 'L' ? J.ankleL : J.ankleR, heel = side === 'L' ? J.heelL : J.heelR, toe = side === 'L' ? J.toeL : J.toeR;
    const mz = (z(hip) + z(knee) + z(ank)) / 3;
    lay.add(mz + 2, <g>
      {limb(c, hip, 16, knee, 13.5, navy, { k: 5 })}{limb(c, knee, 13.4, ank, 10, navy, { k: 4 })}
      {limb(c, lerp3(hip, knee, 0.1), 3, lerp3(knee, ank, 0.9), 2.4, white, { k: 1, lw: 0.8, noRim: true })}
      {shaded(c, capsule(to2(P(heel)), 10, to2(P(toe)), 8.6), boot, { k: 3, lw: 1.6 })}
      {limb(c, lerp3(knee, ank, 0.45), 11.6, lerp3(knee, ank, 0.92), 10.8, boot, { k: 3, lw: 1.5 })}
      {shaded(c, capsule(to2(P(toe)), 8.8, to2(P(add3(toe, V(0, -1, 0)))), 8.8), brass, { k: 2, lw: 1.3 })}
      {cog(to2(P(add3(knee, mul3(J.hipFrame.fwd, 6)))), 9.6, frame * 0.04 * pose.c1 + (side === 'L' ? 0 : 0.4))}
    </g>);
    sock.push({ id: `ground-${side.toLowerCase()}`, kind: 'ground', x: P(ank).x, y: 0 });
  });

  // coat tails (pose-history cloth)
  {
    const l: V3[] = [], r: V3[] = [];
    for (let i = 0; i < 4; i++) {
      const Jh = i === 0 ? J : solveH(s.poseAt(i * 2), DIMS);
      const o = add3(Jh.pelvis, add3(mul3(Jh.hipFrame.fwd, -26 - i * 4), V(0, i * 18 + 4, 0)));
      l.push(add3(o, mul3(Jh.hipFrame.right, 22 + i * 3))); r.push(add3(o, mul3(Jh.hipFrame.right, -22 - i * 3)));
    }
    const d = smoothPath([...l.map((p) => to2(P(p))), ...r.map((p) => to2(P(p))).reverse()], true, 0.6);
    lay.add(z(l[1]) - 4, shaded(c, d, coat, { k: 5, lw: 2 }));
  }

  // torso: lacquered coat + brass engraved cuirass + crossbelts
  {
    const secs = torsoSections(J, ROWS);
    const d = torsoPath(secs, P);
    const front = P(J.chestFrame.fwd).z, back = -front;
    const N: React.ReactNode[] = [shaded(c, d, coat, { k: 7, lw: 2.4 })];
    const sf = (t: number, u: number, side: number, lift = 0) => P(surf(sectionAt(J, ROWS, t, 1.5), u, side, lift));
    if (front > 0.05) {
      const o = clamp(front * 1.5);
      const a = sf(0.84, -0.7, 1), b = sf(0.2, 0.7, 1), a2 = sf(0.84, 0.7, 1), b2 = sf(0.2, -0.7, 1);
      const plate = torsoSections(J, [0.25, 0.55, 0.85].map((t) => ({ ...ROWS[0], t, w: sectionAt(J, ROWS, t).w + 2.5, d: sectionAt(J, ROWS, t).d + 2.5 })));
      const pd = torsoPath(plate, P);
      N.push(<g key="p" opacity={o}>{shaded(c, pd, brass, { k: 5, lw: 2 })}
        {clipped(c, pd, <g>
          {/* engraved star + scrollwork */}
          {(() => { const m = sf(0.55, 0, 1); const pts: Pt[] = []; for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 6 : 14; pts.push({ x: m.x + Math.cos(an) * r * Math.max(0.3, front), y: m.y + Math.sin(an) * r }); } return <path d={poly(pts)} fill="#f7e49a" stroke="#6b4414" strokeWidth={1.4} />; })()}
          {[-1, 1].map((sd) => <path key={sd} d={smoothPath([sf(0.7, sd * 0.25, 1), sf(0.62, sd * 0.55, 1), sf(0.5, sd * 0.7, 1), sf(0.38, sd * 0.45, 1)], false)} stroke="#7a5018" strokeWidth={1.5} fill="none" />)}
          {[0.34, 0.76].map((t) => [-0.78, -0.4, 0, 0.4, 0.78].map((u, i) => { const q = sf(t, u, 1); return <circle key={`${t}${i}`} cx={q.x} cy={q.y} r={1.8} fill="#fff0a8" stroke="#6b4414" strokeWidth={0.8} />; }))}
        </g>)}</g>);
      N.push(<g key="x" opacity={o}>{[[a, b], [a2, b2]].map(([p, q], i) => <path key={i} d={ribbon([p, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, q], [3.6, 3.6, 3.6])} fill={PAL.white} stroke="#4a4458" strokeWidth={1.2} opacity={0.95} />)}</g>);
      [0.9, 0.78, 0.66, 0.5].forEach((t, i) => { void t; void i; });
    }
    // belt + buckle
    const bs = torsoSections(J, [0, 0.1].map((t) => ({ ...ROWS[0], t, w: sectionAt(J, ROWS, t).w + 3, d: sectionAt(J, ROWS, t).d + 3 })));
    N.push(shaded(c, torsoPath(bs, P), mat('#2a1a16', L), { k: 3, lw: 1.8 }));
    if (front > 0.1) { const q = sf(0.05, 0, 1, 2); N.push(<rect key="bk" x={q.x - 7} y={q.y - 6} width={14} height={12} rx={2} fill={PAL.brass} stroke="#4a2d10" strokeWidth={1.4} opacity={clamp(front * 1.5)} />); }
    // wind-up key (back)
    if (back > -0.5) {
      const base = surf(sectionAt(J, ROWS, 0.6), 0, -1);
      const out = add3(base, mul3(J.chestFrame.fwd, -22));
      const ang = frame * (0.04 + 0.22 * pose.c1) * 1;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const bowA = add3(out, add3(mul3(J.chestFrame.right, ca * 16), mul3(J.chestFrame.up, sa * 16))), bowB = add3(out, add3(mul3(J.chestFrame.right, -ca * 16), mul3(J.chestFrame.up, -sa * 16)));
      const kz = z(out);
      lay.add(Math.min(kz, z(J.chestFrame.c) - 2) + (back > 0 ? 8 : -8), <g>
        {limb(c, base, 3.2, out, 3.2, brass, { k: 1.5, lw: 1.2 })}{limb(c, bowA, 3, bowB, 3, brass, { k: 1.5, lw: 1.2 })}
        {shaded(c, capsule(to2(P(bowA)), 8, to2(P(bowA)), 8), brass, { k: 2, lw: 1.5 })}{shaded(c, capsule(to2(P(bowB)), 8, to2(P(bowB)), 8), brass, { k: 2, lw: 1.5 })}
      </g>);
      sock.push({ id: 'wind-key', kind: 'effect', x: P(out).x, y: P(out).y });
    }
    if (dmg > 0.08) for (let i = 0; i < Math.ceil(dmg * 5); i++) { const q = sf(0.3 + (i * 0.17) % 0.5, -0.5 + ((i * 0.41) % 1), 1); N.push(<path key={`c${i}`} d={`M${f1(q.x)},${f1(q.y)} l5,6 l-3,6 l6,7`} stroke="#25080e" strokeWidth={1.8} fill="none" opacity={clamp(front * 2)} />); }
    lay.add(z(J.chestFrame.c) * 0.5 + z(J.pelvis) * 0.5, <g>{N}</g>);
  }

  // arms
  (['L', 'R'] as const).forEach((side) => {
    const sh = side === 'L' ? J.shL : J.shR, el = side === 'L' ? elL : J.elR, wr = side === 'L' ? wrL : J.wrR, hand = side === 'L' ? handL : J.handR;
    const grip = s.weapon === 'drawn' && (side === 'R' || pose.c2 > 0.5);
    const hp = to2(P(hand));
    lay.add((z(sh) + z(el) + z(hand)) / 3 + 3.5, <g>
      {limb(c, sh, 13, el, 11.5, coat, { k: 5 })}{limb(c, el, 11.2, wr, 9.8, coat, { k: 4 })}
      {limb(c, lerp3(el, wr, 0.62), 11.2, lerp3(el, wr, 0.98), 10.6, brass, { k: 3, lw: 1.6 })}
      {cog(to2(P(el)), 8.4, frame * 0.05 * pose.c1)}
      {shaded(c, capsule(to2(P(wr)), 8.6, hp, 8.4), white, { k: 3, lw: 1.5 })}
      {grip && <path d={capsule({ x: hp.x - 6, y: hp.y }, 3, { x: hp.x + 6, y: hp.y }, 3, 3)} fill="#d9d2c8" stroke="#4a4458" strokeWidth={1} />}
    </g>);
    // epaulette
    const out = norm3(sub3(sh, J.chestFrame.c));
    const pc = to2(P(add3(sh, add3(mul3(out, 6), V(0, -5, 0)))));
    lay.add(z(sh) + 5, <g>{Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${f1(pc.x - 15 + i * 5)},${f1(pc.y + 6)} l${f1((i - 3) * 1.4)},${f1(18 + (i % 2) * 5)}`} stroke={PAL.brass} strokeWidth={2.6} strokeLinecap="round" />)}
      {shaded(c, capsule({ x: pc.x - 14, y: pc.y }, 7, { x: pc.x + 14, y: pc.y }, 7), brass, { k: 3, lw: 1.8 })}</g>);
    sock.push({ id: `hand-${side.toLowerCase()}`, kind: side === 'R' ? 'weapon-grip' : 'effect', x: hp.x, y: hp.y });
  });

  // sword
  if (s.weapon !== 'hidden') {
    const w = drawSword(c, wBase, axis, pose.wr, clamp(pose.c3), dmg);
    lay.add(s.weapon === 'stowed' ? z(J.hipL) + 4 : z(J.handR) + 1.5, w.node);
    const q = (v: V3) => to2(P(v));
    sock.push({ id: 'weapon-tip', kind: 'weapon-contact', x: q(w.tip).x, y: q(w.tip).y, angle: (Math.atan2(q(w.tip).y - q(w.hilt).y, q(w.tip).x - q(w.hilt).x) * 180) / Math.PI });
    sock.push({ id: 'weapon-hilt', kind: 'effect', x: q(w.hilt).x, y: q(w.hilt).y });
    sock.push({ id: 'weapon-butt', kind: 'weapon-contact', x: q(w.butt).x, y: q(w.butt).y });
  }

  // head
  const hd = J.head, R = hd.R, C = P(hd.c);
  const faceFront = P(hd.fwd).z;
  lay.add(z(J.neckBase) + 4, limb(c, J.neckBase, 12, hd.c, 11, brass, { k: 3 }));
  const H = new Layers();
  H.add(0, shaded(c, capsule(to2(C), R, to2(P(add3(add3(hd.c, mul3(hd.up, -R * 0.55)), mul3(hd.fwd, R * 0.1)))), R * 0.9), skin, { k: 6, lw: 2.4 }));
  const fx = (u: number, v: number, dep = 1) => facePoint(hd, P, u, v, dep);
  const rollAng = (Math.atan2(P(add3(hd.c, hd.right)).y - C.y, P(add3(hd.c, hd.right)).x - C.x) * 180) / Math.PI;
  const F: React.ReactNode[] = [];
  const k = R / 38;
  [-1, 1].forEach((sd) => {
    const e = fx(sd * 0.42, 0.0), ch = fx(sd * 0.72, 0.3);
    if (ch.vis > 0.05) F.push(<ellipse key={`ch${sd}`} cx={ch.x} cy={ch.y} rx={9 * k * ch.fore} ry={6 * k} fill={PAL.cheek} opacity={0.55} />);
    if (e.vis < 0.06) return;
    const ew = 8.6 * k * e.fore, eh = Math.max(0.8, 9.6 * k * clamp(pose.eyes, 0, 1.5));
    F.push(<g key={`e${sd}`} transform={`translate(${f1(e.x)} ${f1(e.y)}) rotate(${f1(rollAng)})`}>
      <ellipse rx={ew} ry={eh} fill="#fffdf6" stroke="#2a1713" strokeWidth={1.8} />
      <ellipse cx={pose.look * 3 * k} cy={eh * 0.1} rx={Math.max(1.2, ew * 0.62)} ry={Math.max(1, eh * 0.84)} fill="#2d6fae" stroke="#0e2a48" strokeWidth={1.2} />
      <ellipse cx={pose.look * 3 * k} cy={eh * 0.1} rx={Math.max(0.8, ew * 0.3)} ry={Math.max(0.8, eh * 0.45)} fill="#050a14" />
      <circle cx={-ew * 0.25} cy={-eh * 0.35} r={Math.max(0.8, 2.2 * k)} fill="#fff" />
      <path d={`M${-ew - 1},0 Q0,${f1(-eh * 1.5 - 2)} ${ew + 1},0`} fill="none" stroke="#1f100c" strokeWidth={2.4} strokeLinecap="round" />
    </g>);
    const bi = fx(sd * 0.12, -0.3 - pose.brow * 0.1 + (pose.brow < 0 ? 0.12 : 0)), bo = fx(sd * 0.7, -0.38 + pose.brow * -0.06 - (pose.brow < 0 ? 0.04 : 0));
    if (bi.vis > 0.02) F.push(<path key={`b${sd}`} d={ribbon([{ x: bi.x, y: bi.y }, { x: (bi.x + bo.x) / 2, y: (bi.y + bo.y) / 2 - 2 }, { x: bo.x, y: bo.y }], [2.6, 3.4 * k, 1.6])} fill="#2a1713" />);
  });
  { const n = fx(0, 0.2, 1.22); if (n.face > -0.2) F.push(<g key="nose"><circle cx={n.x} cy={n.y} r={5.2 * k} fill="#f0b9a0" stroke="#7a4636" strokeWidth={1.4} /><circle cx={n.x - 1.5} cy={n.y - 1.5} r={1.4} fill="#fff" opacity={0.8} /></g>); }
  // waxed moustache with curled tips
  [-1, 1].forEach((sd) => {
    const a = fx(sd * 0.04, 0.42, 1.1), b = fx(sd * 0.4, 0.5, 1.02), cc = fx(sd * 0.78, 0.38, 0.92);
    if (a.vis > -0.05) F.push(<path key={`m${sd}`} d={ribbon([{ x: a.x, y: a.y }, { x: b.x, y: b.y + 2 }, { x: cc.x, y: cc.y + 3 }, { x: cc.x + sd * 2, y: cc.y - 5 }], [4.2 * k, 4.8 * k, 2.8 * k, 0.8], { tip: true })} fill="#2a1713" stroke="#0d0605" strokeWidth={1} />);
  });
  { const m = fx(0, 0.68, 1.0); if (m.vis > 0.08) { const mw = 8 * m.fore * k, mo = pose.mouth * 9 * k, sm = pose.smile * 3.5 * k; F.push(<g key="mouth" transform={`translate(${f1(m.x)} ${f1(m.y)}) rotate(${f1(rollAng)})`}>
    {mo > 0.6 && <path d={`M${-mw},${f1(-sm)} Q0,${f1(mo * 1.6)} ${mw},${f1(-sm)} Z`} fill="#5a1418" stroke="#2a0608" strokeWidth={1.3} />}
    <path d={`M${-mw},${f1(-sm)} Q0,${f1(2 + sm)} ${mw},${f1(-sm)}`} stroke="#6a2024" strokeWidth={2} fill="none" strokeLinecap="round" /></g>); } }
  if (dmg > 0.15) { const q = fx(0.5, -0.4); if (q.vis > 0.1) F.push(<path key="crack" d={`M${f1(q.x)},${f1(q.y)} l6,10 l-4,7 l8,9`} stroke="#3a2418" strokeWidth={1.6} fill="none" />); }
  if (faceFront > -0.35) H.add(1, <g>{F}</g>);

  // shako hat, plume and brass plate
  {
    const hatD = capPath(hd, P, () => 0.3, 1.1);
    const hc = add3(hd.c, mul3(hd.up, R * 0.88));
    const top = add3(hc, mul3(hd.up, 54));
    const hatBody = shaded(c, capsule(to2(P(hc)), 33, to2(P(top)), 28), mat('#14183a', L, { hi: '#3d4a92', line: '#05061a' }), { k: 6, lw: 2.2 });
    H.add(2, <g>{hatD && shaded(c, hatD, mat('#14183a', L, { hi: '#3d4a92', line: '#05061a' }), { k: 5, lw: 2 })}{hatBody}
      <ellipse cx={P(add3(hc, mul3(hd.up, 4))).x} cy={P(add3(hc, mul3(hd.up, 4))).y} rx={33} ry={9} fill="none" stroke={PAL.brass} strokeWidth={4.5} />
      <ellipse cx={P(add3(top, mul3(hd.up, -3))).x} cy={P(add3(top, mul3(hd.up, -3))).y} rx={28} ry={7} fill="none" stroke={PAL.brass} strokeWidth={4} /></g>);
    const plate = P(add3(add3(hc, mul3(hd.fwd, 30)), mul3(hd.up, 24)));
    if (faceFront > 0.1) H.add(2.2, <g opacity={clamp(faceFront * 2)}>{shaded(c, capsule({ x: plate.x, y: plate.y }, 11 * faceFront + 4, { x: plate.x, y: plate.y + 6 }, 10 * faceFront + 3), brass, { k: 3, lw: 1.6 })}<circle cx={plate.x} cy={plate.y + 3} r={3.2} fill={PAL.plume} stroke="#4a0d14" strokeWidth={1} /></g>);
    const pts: V3[] = [];
    for (let i = 0; i < 7; i++) { const Jh = i === 0 ? J : solveH(s.poseAt(i * 2.2), DIMS); const base = add3(add3(Jh.head.c, mul3(Jh.head.up, R * 0.88 + 54)), mul3(Jh.head.right, 0)); pts.push(add3(add3(base, mul3(Jh.head.up, i * 8)), add3(mul3(Jh.head.fwd, -i * 3 - Math.sin(i * 0.9 + frame * 0.09) * 2), mul3(Jh.head.right, 5 + i * 2.2 + noise1(frame * 0.05 + i, 2) * 3)))); }
    H.add(2.4, shaded(c, chainPath(P, pts, pts.map((_, i) => 7 * Math.sin(((i + 0.6) / 7.4) * Math.PI) + 1), true), mat(PAL.plume, L, { line: '#4a0d14', hi: '#ff8a8a' }), { k: 3, lw: 1.6 }));
    sock.push({ id: 'plume-top', kind: 'effect', x: P(pts[6]).x, y: P(pts[6]).y });
  }
  lay.add(z(hd.c) + 6, <g>{H.render()}</g>);
  sock.push({ id: 'eyes', kind: 'face', x: C.x, y: C.y });

  const bone = (a: V3, b: V3, col: string) => <line x1={P(a).x} y1={P(a).y} x2={P(b).x} y2={P(b).y} stroke={col} strokeWidth={3} strokeLinecap="round" />;
  const rig = <g>{bone(J.pelvis, J.neckBase, '#ffd24a')}{bone(J.neckBase, J.head.c, '#ffd24a')}{bone(J.hipL, J.kneeL, '#7dff9a')}{bone(J.kneeL, J.ankleL, '#7dff9a')}{bone(J.hipR, J.kneeR, '#7dff9a')}{bone(J.kneeR, J.ankleR, '#7dff9a')}{bone(J.shL, elL, '#6fd8ff')}{bone(elL, handL, '#6fd8ff')}{bone(J.shR, J.elR, '#6fd8ff')}{bone(J.elR, J.handR, '#6fd8ff')}{bone(J.shL, J.shR, '#ffd24a')}
    {[J.pelvis, J.neckBase, J.kneeL, J.kneeR, J.ankleL, J.ankleR, J.shL, J.shR, elL, J.elR, handL, J.handR, J.head.c].map((p, i) => <circle key={i} cx={P(p).x} cy={P(p).y} r={4.5} fill="#fff" stroke="#111" strokeWidth={1.6} />)}</g>;
  void DEG;
  return { body: <g>{lay.render()}</g>, rig, sockets: sock, shadow: { rx: 70, ry: 10, cx: P(J.pelvis).x * 0.6 } };
}
