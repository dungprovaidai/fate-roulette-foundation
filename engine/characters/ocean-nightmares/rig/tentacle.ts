// Reusable articulated tentacle solver. Each tentacle is an independent chain: a procedural curl/wave curve (the "muscle
// intent") optionally blended with FABRIK IK so the tip can be planted on the ground or aimed at a target. Deterministic.
import { DEG, lerp } from '../../../core/math';
import { V3, V, add3, fabrik, lerp3, norm3, sub3 } from './vec3';

export interface TentacleCmd {
  az: number;      // azimuth (deg) about the vertical axis, 0 = +x, 90 = +z (forward)
  p0: number;      // initial pitch from straight down (deg); 90 = horizontal outward
  curl: number;    // total additional pitch along the chain (deg, + curls upward/inward)
  wave: number;    // travelling-wave amplitude (deg)
  speed: number;   // wave speed multiplier
  phase: number;
  side?: number;   // sideways drift (deg of azimuth change along the chain)
  target?: V3;     // IK target (character space)
  f: number;       // IK weight 0..1
  reach?: number;  // length multiplier
}

export interface TentacleSpec { n: number; len: number }

export function tentaclePoints(root: V3, spec: TentacleSpec, cmd: TentacleCmd, t: number): V3[] {
  const seg = (spec.len * (cmd.reach ?? 1)) / spec.n;
  const pts: V3[] = [root];
  let p = { ...root };
  for (let i = 0; i < spec.n; i++) {
    const u = (i + 0.5) / spec.n;
    const pitch = (cmd.p0 + cmd.curl * Math.pow(u, 1.25) + cmd.wave * Math.sin(cmd.phase - t * 0.13 * cmd.speed + u * 5.2) * (0.25 + u)) * DEG;
    const az = (cmd.az + (cmd.side ?? 0) * u + cmd.wave * 0.7 * Math.sin(cmd.phase * 1.3 - t * 0.1 * cmd.speed + u * 4.1) * u) * DEG;
    const d = V(Math.sin(pitch) * Math.cos(az), Math.cos(pitch), Math.sin(pitch) * Math.sin(az));
    p = add3(p, { x: d.x * seg, y: d.y * seg, z: d.z * seg });
    pts.push(p);
  }
  if (cmd.target && cmd.f > 0.001) {
    const lens = new Array(spec.n).fill(seg);
    const solved = fabrik(pts, lens, cmd.target, 6);
    return pts.map((q, i) => lerp3(q, solved[i], cmd.f * (i === 0 ? 0 : 1)));
  }
  return pts;
}

/** per-segment belly normal (suction-cup side), consistent along the chain */
export function bellyNormals(pts: V3[], az: number): V3[] {
  const side = V(-Math.sin(az * DEG), 0, Math.cos(az * DEG));
  return pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const t = norm3(sub3(b, a));
    // belly = side x t
    return norm3({ x: side.y * t.z - side.z * t.y, y: side.z * t.x - side.x * t.z, z: side.x * t.y - side.y * t.x });
  });
}
export const tipOf = (pts: V3[]) => pts[pts.length - 1];
export const lerpN = lerp;
