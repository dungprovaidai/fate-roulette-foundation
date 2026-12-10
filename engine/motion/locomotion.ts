// Movement library: IK-planted walk / sneak / run cycles, idles and reaction clips.
import { DEG, clamp, ease, fbm1, noise1, smoothstep } from '../core/math';
import { DIMS, Pose, PoseKey, REST, poseKeys, withPose } from '../rig/skeleton';

export interface LocoParams {
  period: number; // frames per full cycle (two steps)
  stride: number; // distance the planted foot travels backward under the body
  duty: number; // fraction of the cycle a foot stays on the ground
  lift: number; // swing foot height
  lean: number; // forward torso lean
  bob: number; // pelvis vertical travel
  drop: number; // pelvis lowered (crouch) px
  arm: number; // arm swing amplitude
  elbow: number; // base elbow flex
  vault: 1 | -1; // -1 walk (pelvis rises over planted leg), +1 run (pelvis lowest mid-stance)
}
export const WALK: LocoParams = { period: 38, stride: 84, duty: 0.62, lift: 24, lean: 3, bob: 6, drop: 6, arm: 24, elbow: 16, vault: -1 };
export const SNEAK: LocoParams = { period: 56, stride: 58, duty: 0.72, lift: 16, lean: 12, bob: 4, drop: 34, arm: 8, elbow: 40, vault: -1 };
export const JOG: LocoParams = { period: 26, stride: 140, duty: 0.46, lift: 46, lean: 10, bob: 12, drop: 14, arm: 42, elbow: 70, vault: 1 };
export const RUN: LocoParams = { period: 20, stride: 190, duty: 0.36, lift: 66, lean: 17, bob: 20, drop: 22, arm: 58, elbow: 98, vault: 1 };
export const SPRINT: LocoParams = { period: 16, stride: 230, duty: 0.3, lift: 78, lean: 24, bob: 24, drop: 30, arm: 66, elbow: 104, vault: 1 };

/** ground speed (rig px / frame): scroll the world at speed*scale to keep feet planted. */
export const groundSpeed = (p: LocoParams) => p.stride / (p.duty * p.period);

function footAt(phase: number, p: LocoParams, runPitch: boolean) {
  const ph = ((phase % 1) + 1) % 1;
  if (ph < p.duty) {
    const s = ph / p.duty;
    return { x: p.stride / 2 - p.stride * s, y: 0, pitch: s > 0.8 ? lerp3(0, runPitch ? 38 : 22, (s - 0.8) / 0.2) : 0 };
  }
  const s = (ph - p.duty) / (1 - p.duty);
  const e = ease.inOutCubic(s);
  const behind = runPitch ? Math.sin(Math.PI * Math.min(1, s * 1.2)) * 0.18 * p.stride : 0;
  return {
    x: -p.stride / 2 + p.stride * e - behind * (1 - s),
    y: p.lift * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.85)), 0.9),
    pitch: lerp3(runPitch ? 42 : 26, -10, s),
  };
}
const lerp3 = (a: number, b: number, t: number) => a + (b - a) * t;

export function locomotion(t: number, p: LocoParams, extra: Partial<Pose> = {}): Pose {
  const phase = t / p.period;
  const run = p.vault === 1;
  const r = footAt(phase, p, run);
  const l = footAt(phase + 0.5, p, run);
  const bobPh = 4 * Math.PI * (phase - p.duty / 2);
  const bobOff = p.bob * (0.5 + 0.5 * Math.cos(bobPh)) * (p.vault === 1 ? 1 : -1) + (p.vault === 1 ? 0 : p.bob);
  const ca = Math.cos(2 * Math.PI * phase);
  const lean = p.lean + (run ? 1.5 * Math.cos(bobPh) : 0);
  return withPose({
    x: 0,
    y: p.drop + bobOff - (run ? p.bob * 0.4 : 0),
    torso: lean,
    chest: run ? -4 + 3 * Math.sin(2 * Math.PI * phase) : 0,
    head: -lean * 0.65 + 1.5 * Math.sin(bobPh * 0.5),
    rFx: r.x, rFy: r.y, rAnk: r.pitch,
    lFx: l.x, lFy: l.y, lAnk: l.pitch,
    rSh: -p.arm * ca + (run ? 8 : 0),
    lSh: p.arm * ca + (run ? 8 : 0),
    rEl: p.elbow + (run ? 14 * Math.sin(2 * Math.PI * phase + 1) : 6 * Math.sin(2 * Math.PI * phase + 1)),
    lEl: p.elbow + (run ? -14 * Math.sin(2 * Math.PI * phase + 1) : -6 * Math.sin(2 * Math.PI * phase + 1)),
    v: groundSpeed(p),
    ...extra,
  });
}
export const walk = (t: number) => locomotion(t, WALK);
export const sneak = (t: number) =>
  locomotion(t, SNEAK, { eyes: 1.25, brow: 0.6, head: 6 + 6 * noise1(t * 0.05, 3), chest: 6 });
export const jog = (t: number) => locomotion(t, JOG);
export const run = (t: number) => locomotion(t, RUN, { eyes: 1.2, brow: 0.5, mouth: 0.25 + 0.15 * Math.sin(t * 0.6) });
export const runFrantic = (t: number) => locomotion(t, SPRINT, { eyes: 1.35, brow: 0.9, mouth: 0.6 + 0.2 * Math.sin(t * 0.8) });
/** running while glancing back: upper body twists, head snaps back */
export const runLookBack = (t: number) =>
  locomotion(t, RUN, { chest: -16, head: -26, eyes: 1.35, brow: 0.95, mouth: 0.55, rSh: -20 + 30 * Math.sin(t * 0.31), lSh: 80 });

// ------------- idles -------------
export function idle(t: number): Pose {
  const b = Math.sin(t * 0.075);
  const sway = fbm1(t * 0.012, 5);
  return withPose({
    x: sway * 4, y: 2 + b * 1.2, torso: 1 + b * 0.7 + sway * 2, chest: b * 0.8,
    head: noise1(t * 0.02, 9) * 3,
    lSh: 6 + b * 1.5, rSh: -4 - b * 1.5, lEl: 14 + b, rEl: 14 + b,
    lFx: -20, rFx: 18,
    eyes: 1, brow: noise1(t * 0.01, 2) * 0.2, mouth: 0.02,
  });
}
export function idleScared(t: number): Pose {
  const b = Math.sin(t * 0.26);
  const tremble = noise1(t * 1.3, 3) * 1.4;
  return withPose({
    x: tremble, y: 10 + b * 1.6, torso: 8 + b, chest: 6,
    head: 4 + noise1(t * 0.09, 1) * 7, lSh: 32 + b * 3, rSh: 24, lEl: 95, rEl: 105,
    lFx: -26, rFx: 22, lFy: 0, rFy: 0, eyes: 1.35, brow: 1, mouth: 0.15 + 0.1 * Math.max(0, b),
  });
}
/** idle that scans the surroundings: head and eyes sweep */
export function idleAlert(t: number): Pose {
  const i = idle(t);
  return { ...i, torso: 6, head: -6 + 8 * Math.sin(t * 0.06), eyes: 1.2, brow: 0.5, lSh: 22, lEl: 70 };
}

export const crouchHide = (t: number): Pose =>
  poseKeys(t, [
    [0, { y: 6, torso: 4 }],
    [14, { y: 70, torso: 38, chest: 10, head: -10, lFx: -30, rFx: 30, lFy: 0, rFy: 0, lSh: 70, rSh: 50, lEl: 120, rEl: 130, eyes: 1.3, brow: 1, mouth: 0.1 }, 'outBack'],
    [200, { y: 72 + 0, torso: 40 }, 'linear'],
  ]);
export const startle = (t: number): Pose =>
  poseKeys(t, [
    [0, {}],
    [4, { y: 6, torso: -14, chest: -8, head: -10, lSh: 70, rSh: 55, lEl: 40, rEl: 50, eyes: 1.5, brow: 1, mouth: 0.8, lFx: -30, rFx: 28 }, 'outExpo'],
    [24, { y: 14, torso: -6, head: -4, lSh: 52, rSh: 40, lEl: 70, rEl: 80, mouth: 0.35 }, 'outCubic'],
    [60, { y: 12, torso: 4, head: 2, mouth: 0.15 }, 'inOutCubic'],
  ], idle(0));
export const stumble = (t: number): Pose =>
  poseKeys(t, [
    [0, locomotion(0, RUN)],
    [8, { y: 34, torso: 34, chest: 6, rFx: -70, rFy: 26, lFx: 70, lFy: 0, lSh: 105, rSh: 125, lEl: 20, rEl: 20, eyes: 1.5, brow: 1, mouth: 0.9 }, 'outCubic'],
    [16, { y: 92, torso: 62, head: -20, rFx: -110, rFy: 50, lFx: 120, lFy: 2, lSh: 140, rSh: 150, lEl: 8, rEl: 8 }, 'inQuad'],
    [20, { y: 128, torso: 84, chest: -10, head: -30, rFx: -150, rFy: 12, lFx: -80, lFy: 6, lSh: 100, rSh: 115, lEl: 20, rEl: 30, mouth: 0.5 }, 'inQuad'],
    [26, { y: 132, torso: 88, rFx: -160, rFy: 4, lFx: -100, lFy: 2, lSh: 88, rSh: 98, mouth: 0.2 }, 'outCubic'],
    [80, { y: 130, torso: 85, head: -35, chest: -8, lSh: 80, rSh: 85, mouth: 0.5, eyes: 1.4 }, 'linear'],
  ]);
export const getUp = (t: number): Pose =>
  poseKeys(t, [
    [0, stumble(80)],
    [14, { y: 96, torso: 70, head: -30, lSh: 60, lEl: 12, rSh: 70, rEl: 20, lFx: -60, rFx: -20, lFy: 0, rFy: 0 }, 'outCubic'],
    [28, { y: 54, torso: 40, head: -14, lSh: 40, rSh: 50, lEl: 60, rEl: 70, lFx: -40, rFx: 18, eyes: 1.4, brow: 1, mouth: 0.4 }, 'outCubic'],
    [42, { y: 16, torso: 12, head: 0, lSh: 20, rSh: 10, lEl: 50, rEl: 60, lFx: -24, rFx: 20 }, 'outBack'],
  ]);
export const gasp = (t: number): Pose => poseKeys(t, [[0, idle(0)], [6, { torso: -8, head: -8, eyes: 1.5, mouth: 0.7, brow: 1, lSh: 38, rSh: 28, lEl: 90, rEl: 90 }, 'outExpo'], [90, { torso: -2, mouth: 0.3 }, 'inOutCubic']]);

/** Tiny cycle for jitter / breath; deterministic phase offset avoids robotic sync. */
export const _loco = { DIMS, REST, DEG, clamp, smoothstep };
