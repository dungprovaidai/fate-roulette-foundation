// Shared humanoid body-part builders (torso lofts, limbs, armour capsules, boots, hands, trailing cloth/hair).
import { Ang, V, V3, add, fp, frameOf, mul, norm, sub, mix3, len } from './math3';
import { Mat, RC, Ring, Scene, ellipsoid, loft, ribbon, solid, LoftOpts, SolidOpts } from './paint';
import { Sol } from './humanoid';
import { BuildCtx, Evaluated } from './character';

/** u: 0 pelvis centre .. 1 neck base. spec = [u, halfWidth, halfDepth][] */
export function spineRing(sol: Sol, u: number, w: number, d: number): Ring {
  const { pelvis, waist, neckBase } = sol.j;
  const f1 = sol.P.waist / (sol.P.waist + sol.P.chestLen);
  const c = u <= f1 ? mix3(pelvis, waist, u / f1) : mix3(waist, neckBase, (u - f1) / (1 - f1));
  const k = Math.min(1, Math.max(0, (u - f1 * 0.4) / (f1 * 1.2 + 0.0001)));
  const fP = sol.frames.pelvis, fC = sol.frames.chest;
  const ax = mix3(fP.z, fC.z, k), az = mix3(fP.x, fC.x, k);
  return { c, ax: mul(norm(ax), w), az: mul(norm(az), d) };
}
export const torsoRings = (sol: Sol, spec: [number, number, number][]): Ring[] => spec.map(([u, w, d]) => spineRing(sol, u, w, d));

export const balls = (centers: V3[], radii: number[], lat = 3, lon = 8): V3[] => {
  const out: V3[] = [];
  centers.forEach((c, i) => out.push(...ellipsoid(c, V(radii[i], 0, 0), V(0, radii[i], 0), V(0, 0, radii[i]), lat, lon)));
  return out;
};
/** armour capsule between two joints (hull of two spheres, optionally flattened) */
export function capsule(sc: Scene, rc: RC, a: V3, b: V3, ra: number, rb: number, m: Mat, o: SolidOpts = {}) {
  solid(sc, rc, balls([a, b], [ra, rb]), m, { round: Math.min(ra, rb) * 0.9, ...o });
}
/** plate hugging a bone between fractions t0..t1 */
export function plate(sc: Scene, rc: RC, a: V3, b: V3, t0: number, t1: number, ra: number, rb: number, m: Mat, o: SolidOpts = {}) {
  capsule(sc, rc, mix3(a, b, t0), mix3(a, b, t1), ra, rb, m, o);
}
export function limb(sc: Scene, rc: RC, pts: V3[], radii: number[], m: Mat, o: SolidOpts & { seg?: number } = {}) {
  ribbon(sc, rc, pts, radii, m, o);
}
export function arm(sol: Sol, s: 'L' | 'R'): V3[] { return [sol.j['sh' + s], sol.j['elb' + s], sol.j['wrist' + s], sol.j['hand' + s]]; }
export function leg(sol: Sol, s: 'L' | 'R'): V3[] { return [sol.j['hip' + s], sol.j['knee' + s], sol.j['ankle' + s]]; }

export function hand(sc: Scene, rc: RC, sol: Sol, s: 'L' | 'R', m: Mat, o: SolidOpts & { size?: number } = {}) {
  const r = sol.P.handR * (o.size ?? 1);
  const h = sol.j['hand' + s], w = sol.j['wrist' + s];
  const dir = norm(sub(h, w));
  const side = s === 'L' ? -1 : 1;
  const pts = [...balls([h, add(h, mul(dir, r * 0.7)), add(add(h, mul(dir, r * 0.2)), V(0, 0, 0))], [r * 0.85, r * 0.7, r * 0.8], 3, 7), ...balls([add(add(w, mul(dir, r * 0.6)), V(0, r * 0.25, side * r * 0.5))], [r * 0.4], 2, 5)];
  solid(sc, rc, pts, m, { round: r * 0.5, bias: 0.3, lw: 1.2, ...o });
}
export function boot(sc: Scene, rc: RC, sol: Sol, s: 'L' | 'R', m: Mat, o: SolidOpts & { shaft?: number; width?: number; toe?: number } = {}) {
  const F = s === 'L' ? sol.frames.footL : sol.frames.footR;
  const A = F.o, fdir = F.x, w = (o.width ?? 6.2);
  const knee = sol.j['knee' + s];
  const shin = norm(sub(knee, A));
  const shaftTop = add(A, mul(shin, sol.P.legL * (o.shaft ?? 0.28)));
  const toe = add(A, mul(fdir, sol.P.footL * 0.82 * (o.toe ?? 1)));
  const heel = sub(A, mul(fdir, sol.P.footL * 0.2));
  const dn = V(0, -sol.P.ankleH * 0.55, 0);
  const pts = balls([add(toe, V(0, -sol.P.ankleH * 0.2, 0)), add(mul(add(toe, A), 0.5), V(0, -sol.P.ankleH * 0.3, 0)), add(heel, dn), A, shaftTop], [w * 0.55, w * 0.7, w * 0.68, w * 0.95, w * 0.9], 3, 8);
  solid(sc, rc, pts, m, { round: w * 0.8, ...o });
}
export function torso(sc: Scene, rc: RC, rings: Ring[], m: Mat, o: LoftOpts = {}) { loft(sc, rc, rings, m, o); }

/** Lag-sampled trailing chain (cloaks, hair, scarves, tabards). anchorOf maps an evaluated pose to the chain root;
 *  each link samples the animation `lag * i` seconds in the past => deterministic secondary motion with no state. */
export function trailChain(c: BuildCtx, anchorOf: (ev: Evaluated) => V3, n: number, seg: number, opts: { lag?: number; drag?: number; sway?: number; swayHz?: number; phase?: number; fall?: V3; wind?: V3 } = {}): V3[] {
  const lag = opts.lag ?? 0.045, drag = opts.drag ?? 0.7;
  const a0 = anchorOf(c.ev);
  const out: V3[] = [a0];
  let prev = a0;
  for (let i = 1; i <= n; i++) {
    const past = c.at(-lag * i);
    const a = anchorOf(past);
    const lagOff = sub(a, a0);
    const v = c.pose.vel * lag * i * 0.012 * (opts.drag ?? 1);
    const sw = Math.sin(c.time * (opts.swayHz ?? 1.6) * 6.283 + i * 0.7 + (opts.phase ?? 0)) * (opts.sway ?? 0.5) * i * 0.35;
    const fall = opts.fall ?? V(0, -1, 0);
    let target = add(add(prev, mul(fall, seg)), V(-v * seg * 0.1 + sw * 0.15, 0, sw));
    target = add(target, mul(lagOff, drag * (i / n) * 0.5));
    if (opts.wind) target = add(target, mul(opts.wind, i * 0.3));
    const d = norm(sub(target, prev));
    prev = add(prev, mul(d, seg));
    out.push(prev);
  }
  return out;
}
export const dist3 = (a: V3, b: V3) => len(sub(a, b));
export { frameOf, fp };
export type { Ang };
