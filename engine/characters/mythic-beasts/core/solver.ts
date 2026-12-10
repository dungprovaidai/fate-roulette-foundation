// Shared articulated-body solver: FK spine/neck/head, 3D two-bone IK arms & legs (plantigrade or digitigrade),
// weapon frame with off-hand grip, procedural tail chain. Characters without legs (serpents) set legs:false.
import { Frame, V3, add, child, dirW, eul, ik2, madd, mul, norm, rootFrame, toW, sub, lerp3 } from './math3';
import { Pose } from './pose';

export interface Prop {
  hipH: number; hipW: number; spine: number; chestH: number; shW: number; shH: number; neck: number; headR: number;
  thigh: number; calf: number; mt: number; mtA: number; toe: number; upper: number; fore: number; hand: number;
  legs: boolean; tailN?: number; tailL?: number; tailBase?: V3;
}
export interface Limb3 { s: V3; e: V3; w: V3; tip: V3; dir: V3 }
export interface Leg3 { hip: V3; knee: V3; hock: V3; ball: V3; toe: V3; fwd: V3; grounded: boolean }
export interface Skel {
  root: V3; pelvis: Frame; spine: Frame; chest: Frame; neckF: Frame; head: Frame; headC: V3;
  arm: { l: Limb3; r: Limb3 }; leg: { l: Leg3; r: Leg3 } | null;
  weapon: Frame; wdir: V3; tail: V3[]; hipPts: { l: V3; r: V3 };
}

export function baseRest(P: Prop): Pose {
  const reach = (P.upper + P.fore) * 0.9;
  return {
    px: 0, py: 0, pz: 0, pyaw: 0, ppitch: 0, proll: 0, bend: 0, lean: 0, twist: 0, nk: 0, hp: 0, hr: 0, hy: 0,
    lhx: 4, lhy: P.shH - reach, lhz: P.shW + 6, rhx: 4, rhy: P.shH - reach, rhz: P.shW + 6, lsh: 0, rsh: 0, lel: 0, rel: 0, aW: 0,
    lfx: 0, lfy: 5, lfz: P.hipW, lfp: 0, lfw: 0, rfx: 0, rfy: 5, rfz: P.hipW, rfp: 0, rfw: 0,
    wp: 0, wr: 0, wy: 0, wl: 1, lg: 0,
    tp: 0, tc: 0, ty: 0, tw: 6, ts: 0.12,
    eye: 1, brow: 0, mouth: 0, smile: 0, gx: 0, gy: 0, snarl: 0, pup: 1, lid: 0,
  };
}

export function solve(P: Prop, p: Pose, t = 0): Skel {
  const root: V3 = [p.px, P.hipH + p.py, p.pz];
  const pelvis = rootFrame(root, p.ppitch, p.proll, p.pyaw);
  const spine = child(pelvis, [0, P.spine * 0.45, 0], p.bend * 0.45, p.lean * 0.45, p.twist * 0.45);
  const chest = child(spine, [0, P.spine * 0.55, 0], p.bend * 0.55, p.lean * 0.55, p.twist * 0.55);
  const neckF = child(chest, [0, P.chestH, 0], p.nk, 0, 0);
  const head = child(neckF, [0, P.neck, 0], p.hp, p.hr, p.hy);
  const headC = toW(head, [0, P.headR * 0.95, 0]);

  const shoulder = (side: 1 | -1, sh: number) => toW(chest, [0, P.shH + sh, side * P.shW]);
  const arms = {} as { l: Limb3; r: Limb3 };
  let weapon: Frame = child({ ...chest, o: [0, 0, 0] }, [0, 0, 0], p.wp, p.wr, p.wy);
  let wdir: V3 = weapon.y;
  const solveArm = (side: 1 | -1, k: 'l' | 'r', tgtOverride?: V3) => {
    const s = shoulder(side, p[k + 'sh'] ?? 0);
    const hx = p[k + 'hx'], hy = p[k + 'hy'], hz = p[k + 'hz'];
    const tc = toW(chest, [hx, hy, hz * side]);
    const tw: V3 = [p.px + hx, P.hipH + p.py + hy + P.spine + P.chestH * 0.3, p.pz + hz * side];
    let tgt = lerp3(tc, tw, p.aW);
    if (tgtOverride) tgt = tgtOverride;
    const el = p[k + 'el'] ?? 0;
    const pole = add(add(mul(chest.z, side * (0.22 + el * 0.05)), mul(chest.y, -0.55)), mul(chest.x, -0.3));
    const { mid, end } = ik2(s, tgt, P.upper, P.fore, pole);
    const dir = norm(sub(end, mid));
    return { s, e: mid, w: end, tip: madd(end, dir, P.hand), dir } as Limb3;
  };
  arms.r = solveArm(-1, 'r');
  weapon = { ...weapon, o: arms.r.w };
  wdir = weapon.y;
  if (p.lg > 0) arms.l = solveArm(1, 'l', madd(arms.r.w, wdir, p.lg * (p.wl || 1)));
  else arms.l = solveArm(1, 'l');

  let leg: Skel['leg'] = null;
  const hipPts = { l: toW(pelvis, [0, -2, P.hipW]), r: toW(pelvis, [0, -2, -P.hipW]) };
  if (P.legs) {
    const mkLeg = (side: 1 | -1, k: 'l' | 'r'): Leg3 => {
      const hip = side > 0 ? hipPts.l : hipPts.r;
      const fw = (p[k + 'fw'] ?? 0) * Math.PI / 180;
      const fwd: V3 = [Math.cos(fw), 0, Math.sin(fw) * 1];
      const ball: V3 = [p[k + 'fx'], p[k + 'fy'], p[k + 'fz'] * side];
      const a = (P.mtA + (p[k + 'fp'] ?? 0)) * Math.PI / 180;
      const hock = add(add(ball, mul(fwd, -Math.cos(a) * P.mt)), [0, Math.sin(a) * P.mt, 0] as V3);
      const pole = add(mul(pelvis.x, 1), mul(pelvis.z, side * 0.12));
      const { mid, end } = ik2(hip, hock, P.thigh, P.calf, pole);
      return { hip, knee: mid, hock: end, ball, toe: madd(ball, fwd, P.toe), fwd, grounded: ball[1] < 9 };
    };
    leg = { l: mkLeg(1, 'l'), r: mkLeg(-1, 'r') };
  }
  // tail chain (FK integrated from pelvis)
  const tail: V3[] = [];
  if (P.tailN) {
    const base = toW(pelvis, P.tailBase ?? [-6, -4, 0]);
    tail.push(base);
    let pos = base;
    for (let i = 0; i < P.tailN; i++) {
      const u = i / P.tailN;
      const wv = p.tw * Math.sin(t * p.ts - i * 0.55) * (0.4 + u);
      const pit = p.tp + p.tc * i + wv * 0.5;
      const yaw = p.ty + wv;
      const d = dirW(pelvis, eul([-1, 0, 0], -pit, 0, yaw));
      pos = madd(pos, d, P.tailL ?? 20);
      tail.push(pos);
    }
  }
  return { root, pelvis, spine, chest, neckF, head, headC, arm: arms, leg, weapon, wdir, tail, hipPts };
}
