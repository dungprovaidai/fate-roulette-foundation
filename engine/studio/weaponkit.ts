// Weapon attachment helpers shared by all character packages. A weapon lives in a frame whose x-axis runs butt -> tip.
import { Frame, V, V3, add, mul, norm, cross, sub, dot } from './math3';
export type { Frame };
import { Sol } from './humanoid';
import { WeaponSpec, WeaponState } from './character';
import { Mat, RC, Scene, ribbon, solid, SolidOpts } from './paint';
import { balls } from './body';

/** point at distance s along the weapon (+ offsets along its local y / z axes) */
export function weaponPt(sol: Sol, spec: WeaponSpec, s: number, y = 0, z = 0): V3 {
  const F = sol.frames.weapon;
  const butt = sub(F.o, mul(F.x, spec.gripS + sol.pose.ws));
  return add(add(add(butt, mul(F.x, s)), mul(F.y, y)), mul(F.z, z));
}
/** Re-seat the weapon on the character's back / hip (sheathed state): dir & pos are in chest-frame units. */
export function sheathWeapon(sol: Sol, spec: WeaponSpec, pos: V3, dir: V3) {
  const C = sol.frames.chest;
  const w = (v: V3) => add(add(mul(C.x, v.x), mul(C.y, v.y)), mul(C.z, v.z));
  const x = norm(w(dir));
  const y0 = V(0, 1, 0);
  let y = norm(sub(y0, mul(x, dot(y0, x))));
  const z = cross(x, y);
  y = cross(z, x);
  const o = add(add(C.o, w(pos)), mul(x, spec.gripS));
  sol.frames.weapon = { o, x, y, z };
  sol.pose = { ...sol.pose, ws: 0 };
}
export function shaft(sc: Scene, rc: RC, sol: Sol, spec: WeaponSpec, s0: number, s1: number, r0: number, r1: number, m: Mat, o: SolidOpts = {}) {
  const pts = [0, 1 / 3, 2 / 3, 1].map((u) => weaponPt(sol, spec, s0 + (s1 - s0) * u));
  ribbon(sc, rc, pts, [r0, (r0 * 2 + r1) / 3, (r0 + r1 * 2) / 3, r1], m, { seg: 2, ...o });
}
/** flat blade/leaf outline in the weapon's x/z plane: profile = [s, halfWidth][] (thin in y) */
export function blade(sc: Scene, rc: RC, sol: Sol, spec: WeaponSpec, profile: [number, number][], thick: number, m: Mat, o: SolidOpts = {}) {
  const pts: V3[] = [];
  for (const [s, w] of profile) for (const sg of [-1, 1]) for (const yy of [-thick, thick]) pts.push(weaponPt(sol, spec, s, yy * (w > 0.5 ? 1 : 0.2), sg * w));
  solid(sc, rc, pts, m, { sharp: true, ...o });
}
export const ballsAt = (sol: Sol, spec: WeaponSpec, ss: number[], r: number[]) => balls(ss.map((s) => weaponPt(sol, spec, s)), r, 2, 6);
