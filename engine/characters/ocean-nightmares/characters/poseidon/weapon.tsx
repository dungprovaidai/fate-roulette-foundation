// Poseidon's trident "Thalassarch": engraved shaft, leather grip, gilded hub with a tide-gem, scrolling wave fins and
// three barbed prongs. Built from true 3D points so it reads correctly from every angle.
import React from 'react';
import { V3, add3, mul3, norm3, sub3 } from '../../rig/vec3';
import { Ctx, Mat, Pt, capsule, f1, mat, mix, rgrad, ribbon, shaded, smoothPath, to2 } from '../../rig/paint';
import { axisFrame } from '../../rig/humanoidArt';

export const TRIDENT = { len: 450, grip: 0.4, shaft: 330 };

export interface WeaponOut { node: React.ReactNode; zMid: number; tip: V3; prongL: V3; prongR: V3; hub: V3; butt: V3; gripPt: V3 }

export function drawTrident(c: Ctx, base: V3, axisIn: V3, roll: number, glow: number, damage = 0): WeaponOut {
  const P = c.proj, L = c.L;
  const ax = norm3(axisIn);
  const F = axisFrame(ax, roll);
  const at = (s: number, lat = 0, dep = 0) => add3(add3(add3(base, mul3(ax, s)), mul3(F.a, lat)), mul3(F.b, dep));
  const gold = mat('#d5a84c', L, { shade: '#8a5a22', hi: '#fff0a8', line: '#4a2d10' });
  const steel = mat(mix('#2a8fa6', '#6c7378', damage * 0.4), L, { shade: '#0e3f55', hi: '#aef4f0', line: '#08222f' });
  const leather = mat('#4a2f26', L, { line: '#1c0f0c' });
  const pt = (v: V3) => to2(P(v));
  const parts: { z: number; n: React.ReactNode }[] = [];
  const add = (v: V3[], n: React.ReactNode) => parts.push({ z: v.reduce((a, p) => a + P(p).z, 0) / v.length, n });

  // shaft
  const s0 = at(0), s1 = at(TRIDENT.shaft);
  parts.push({ z: P(at(160)).z, n: shaded(c, capsule(pt(s0), 6.2, pt(s1), 5.6), steel, { k: 3.4, lw: 2 }) });
  // engraved spiral flutes along the shaft
  const flutes: Pt[] = [];
  for (let i = 0; i <= 40; i++) flutes.push(pt(at((i / 40) * TRIDENT.shaft, Math.sin(i * 0.9) * 3.4, Math.cos(i * 0.9) * 3.4)));
  parts.push({ z: P(at(160)).z + 0.1, n: <path d={'M' + flutes.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' L')} stroke="#bdf6f0" strokeWidth={1} fill="none" opacity={0.55} /> });
  // leather grip
  parts.push({ z: P(at(150)).z + 0.2, n: shaded(c, capsule(pt(at(TRIDENT.len * 0.4 - 36)), 7.6, pt(at(TRIDENT.len * 0.4 + 40)), 7.6), leather, { k: 3, lw: 1.8 }) });
  // gold bands + butt spike
  [28, 112, 232, 300].forEach((s) => parts.push({ z: P(at(s)).z + 0.2, n: shaded(c, capsule(pt(at(s - 5)), 8, pt(at(s + 5)), 8), gold, { k: 3, lw: 1.5 }) }));
  const butt = at(-18);
  parts.push({ z: P(at(0)).z + 0.2, n: shaded(c, poly3(pt(at(-2, 6)), pt(butt), pt(at(-2, -6))), gold, { k: 2, lw: 1.5 }) });

  // hub: gilded collar, scroll fins and tide-gem
  const hub = at(TRIDENT.shaft + 14);
  parts.push({ z: P(hub).z + 0.3, n: shaded(c, capsule(pt(at(TRIDENT.shaft - 4)), 11, pt(at(TRIDENT.shaft + 28)), 14), gold, { k: 4, lw: 2 }) });
  [-1, 1].forEach((sd) => {
    const fin: V3[] = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return at(TRIDENT.shaft + 6 + u * 46 + Math.sin(u * 3.1) * 8, sd * (12 + 24 * Math.sin(u * 2.4)), 0); });
    add(fin, <path d={ribbon(fin.map(pt), fin.map((_, i) => 6 - i * 0.55).map((w) => Math.max(0.8, w)), { tip: true })} fill="#d5a84c" stroke="#4a2d10" strokeWidth={1.6} />);
  });

  // prongs
  const prong = (lat: number, curve: number) => {
    const pts: V3[] = Array.from({ length: 11 }, (_, i) => {
      const u = i / 10;
      const out = lat * (1 - Math.pow(1 - Math.min(1, u * 1.35), 2.2)) * curve;
      return at(TRIDENT.shaft + 26 + u * 94 + (lat === 0 ? u * 6 : 0), out + (lat === 0 ? 0 : Math.sign(lat) * 14 * (1 - u)), 0);
    });
    const ws = pts.map((_, i) => (lat === 0 ? [6.5, 6, 5.5, 5.2, 5, 5.5, 8.5, 7, 4.5, 2.2, 0.4][i] : [6, 5.6, 5.2, 5, 4.8, 5.4, 7.6, 6, 3.8, 1.8, 0.3][i]));
    return { pts, ws };
  };
  const prongs = [prong(0, 1), prong(-54, 1), prong(54, 1)];
  prongs.forEach(({ pts, ws }) => {
    const d = ribbon(pts.map(pt), ws, { tip: true });
    add(pts, shaded(c, d, steel, { k: 3, lw: 1.8 }));
    // barb
    const b0 = pts[7], b1 = add3(pts[6], mul3(F.b, 0));
    void b0; void b1;
  });
  // glowing gem
  if (true) {
    const g = P(at(TRIDENT.shaft + 18, 0, 6));
    const [gd, gf] = rgrad(c, [[0, '#ffffff', 1], [0.35, '#7ff8ea', 0.95], [1, '#2aa8b8', 0.0]], { cx: g.x, cy: g.y, r: 17 + glow * 26 });
    parts.push({ z: g.z + 1, n: <g>{gd}<circle cx={f1(g.x)} cy={f1(g.y)} r={17 + glow * 26} fill={gf} opacity={0.45 + glow * 0.5} /><circle cx={f1(g.x)} cy={f1(g.y)} r={6.5} fill="#bffcf4" stroke="#0e5a68" strokeWidth={1.6} /></g> });
  }
  if (glow > 0.05) {
    [prongs[0], prongs[1], prongs[2]].forEach(({ pts }, i) => {
      const t = P(pts[10]);
      const [gd, gf] = rgrad(c, [[0, '#ffffff', 0.95], [0.4, '#6ff3e6', 0.55], [1, '#6ff3e6', 0]], { cx: t.x, cy: t.y, r: 22 + glow * 16 });
      parts.push({ z: t.z + 2, n: <g key={i}>{gd}<circle cx={f1(t.x)} cy={f1(t.y)} r={22 + glow * 16} fill={gf} opacity={glow} /></g> });
    });
  }
  const sorted = [...parts].sort((a, b) => a.z - b.z);
  return {
    node: <g>{sorted.map((p, i) => <React.Fragment key={i}>{p.n}</React.Fragment>)}</g>,
    zMid: P(at(220)).z,
    tip: prongs[0].pts[10], prongL: prongs[1].pts[10], prongR: prongs[2].pts[10], hub, butt, gripPt: at(TRIDENT.len * TRIDENT.grip),
  };
}
const poly3 = (a: Pt, b: Pt, c: Pt) => smoothPath([a, b, c], true, 0);
export const _unused = sub3;
export type { Mat };
