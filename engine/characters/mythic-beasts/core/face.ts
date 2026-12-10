// Shared face + VFX helpers (2D art authored in local px, wrapped onto the head by Scene.decal)
import type { Scene } from './scene';
import { V3 } from './math3';
import { rng } from '../../../core/math';

export interface EyeO {
  w: number; h: number; open: number; slant: number; side: 1 | -1; sclera: string; iris: string; irisR: number; pupil: 'round' | 'slit' | 'none' | 'small';
  pupilC: string; line: string; lid?: string; gx: number; gy: number; glow?: string; lash?: number; pupSize?: number; ring?: string; lidDroop?: number; shine?: number;
}
const n1 = (v: number) => Math.round(v * 10) / 10;
export function eye(S: Scene, o: EyeO): string {
  const open = Math.max(0.04, o.open);
  const iy = Math.tan((o.slant * Math.PI) / 180) * o.w * 0.55;
  const I = [-o.side * o.w, iy], O = [o.side * o.w, -iy * 0.8];
  const top = -2 * o.h * Math.min(open, 1.25) + (o.lidDroop ?? 0) * 0.2;
  const bot = 2 * o.h * 0.42 * Math.min(1, open + 0.35);
  const almond = `M${n1(I[0])} ${n1(I[1])}Q${n1(o.side * -o.w * 0.1)} ${n1(top)} ${n1(O[0])} ${n1(O[1])}Q${n1(o.side * -o.w * 0.1)} ${n1(bot)} ${n1(I[0])} ${n1(I[1])}Z`;
  const cid = S.id('e');
  S.defs.push(`<clipPath id="${cid}"><path d="${almond}"/></clipPath>`);
  const gx = o.gx * o.w * 0.45, gy = o.gy * o.h * 0.5 - o.h * 0.1;
  let s = '';
  if (o.glow) s += `<circle r="${o.w * 2.2}" fill="${S.glow(o.glow)}" fill-opacity=".9"/>`;
  s += `<path d="${almond}" fill="${o.sclera}"/><g clip-path="url(#${cid})">`;
  const ir = o.irisR;
  s += `<ellipse cx="${n1(gx)}" cy="${n1(gy)}" rx="${ir}" ry="${n1(ir * 1.12)}" fill="${o.iris}"/>`;
  s += `<ellipse cx="${n1(gx)}" cy="${n1(gy + ir * 0.35)}" rx="${n1(ir * 0.8)}" ry="${n1(ir * 0.55)}" fill="#fff" fill-opacity=".16"/>`;
  if (o.ring) s += `<ellipse cx="${n1(gx)}" cy="${n1(gy)}" rx="${ir}" ry="${n1(ir * 1.12)}" fill="none" stroke="${o.ring}" stroke-width="${n1(ir * 0.18)}"/>`;
  const ps = o.pupSize ?? 1;
  if (o.pupil === 'round') s += `<circle cx="${n1(gx)}" cy="${n1(gy)}" r="${n1(ir * 0.46 * ps)}" fill="${o.pupilC}"/>`;
  if (o.pupil === 'small') s += `<circle cx="${n1(gx)}" cy="${n1(gy)}" r="${n1(ir * 0.28 * ps)}" fill="${o.pupilC}"/>`;
  if (o.pupil === 'slit') s += `<ellipse cx="${n1(gx)}" cy="${n1(gy)}" rx="${n1(ir * 0.17 * ps)}" ry="${n1(ir * 1.15)}" fill="${o.pupilC}"/>`;
  if (o.shine !== 0) s += `<circle cx="${n1(gx - ir * 0.32)}" cy="${n1(gy - ir * 0.38)}" r="${n1(Math.max(0.8, ir * 0.2))}" fill="#fff" fill-opacity=".95"/><circle cx="${n1(gx + ir * 0.3)}" cy="${n1(gy + ir * 0.42)}" r="${n1(Math.max(0.5, ir * 0.1))}" fill="#fff" fill-opacity=".6"/>`;
  s += `<path d="M${n1(I[0])} ${n1(I[1])}Q${n1(o.side * -o.w * 0.1)} ${n1(top)} ${n1(O[0])} ${n1(O[1])}" fill="none" stroke="${o.line}" stroke-width="${n1(o.h * 0.9)}" stroke-opacity=".5"/>`;
  s += `</g>`;
  s += `<path d="M${n1(I[0])} ${n1(I[1])}Q${n1(o.side * -o.w * 0.1)} ${n1(top)} ${n1(O[0])} ${n1(O[1])}" fill="none" stroke="${o.lid ?? o.line}" stroke-width="${n1(Math.max(1.4, o.h * 0.5))}" stroke-linecap="round"/>`;
  s += `<path d="M${n1(I[0])} ${n1(I[1])}Q${n1(o.side * -o.w * 0.1)} ${n1(bot)} ${n1(O[0])} ${n1(O[1])}" fill="none" stroke="${o.line}" stroke-width="${n1(Math.max(0.9, o.h * 0.22))}" stroke-linecap="round" stroke-opacity=".7"/>`;
  if (o.lash) s += `<path d="M${n1(O[0])} ${n1(O[1])}l${n1(o.side * o.lash)} ${n1(-o.lash * 0.9)}" stroke="${o.line}" stroke-width="${n1(Math.max(1.4, o.h * 0.45))}" stroke-linecap="round" fill="none"/>`;
  return s;
}

/** Deterministic particles in character space. */
export function motes(seed: number, n: number, fn: (i: number, r: () => number) => void) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) fn(i, r);
}
/** Ring lying on the ground plane (projected). */
export function groundRing(S: Scene, c: V3, r: number, stroke: string, w: number, op: number, z: number, fill?: string) {
  const pts: V3[] = [];
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push([c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r]); }
  const sp = pts.map((p) => S.P(p));
  const d = 'M' + sp.map((p) => `${n1(p.x)} ${n1(p.y)}`).join('L') + 'Z';
  S.add(z, `<path d="${d}" fill="${fill ?? 'none'}" stroke="${stroke}" stroke-width="${w}" fill-opacity="${n1(op * 100) / 100}" stroke-opacity="${n1(op * 100) / 100}" stroke-linejoin="round"/>`);
}
export function glowDot(S: Scene, p: V3, r: number, color: string, op = 1, z = 700) {
  const q = S.P(p);
  S.add(z, `<circle cx="${n1(q.x)}" cy="${n1(q.y)}" r="${n1(r)}" fill="${S.glow(color)}" fill-opacity="${op}"/>`);
}
/** crescent slash (screen space) from a to b bulging by `bulge`. */
export function slash(S: Scene, a: V3, b: V3, bulge: number, w: number, color: string, op: number, z = 800, core = '#fff') {
  const A = S.P(a), B = S.P(b);
  const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
  const dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l, ny = dx / l;
  const cx = mx + nx * bulge * 2, cy = my + ny * bulge * 2;
  const cx2 = mx + nx * (bulge * 2 - w * 1.4), cy2 = my + ny * (bulge * 2 - w * 1.4);
  const d = `M${n1(A.x)} ${n1(A.y)}Q${n1(cx)} ${n1(cy)} ${n1(B.x)} ${n1(B.y)}Q${n1(cx2)} ${n1(cy2)} ${n1(A.x)} ${n1(A.y)}Z`;
  S.add(z, `<path d="${d}" fill="${color}" fill-opacity="${op}"/><path d="${d}" fill="none" stroke="${core}" stroke-width="1.2" stroke-opacity="${op * 0.9}"/>`);
}
