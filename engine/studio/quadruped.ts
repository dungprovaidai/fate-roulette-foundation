// Reusable QUADRUPED rig (horse gaits, rearing, saddle socket). Specialised skeleton — not a humanoid.
// Gaits are phase-driven (planted hooves guaranteed by IK): stand / walk / trot / canter / gallop.
import { Ang, Frame, V, V3, add, frameOf, fp, ik2, mul, rot, sub } from './math3';

export interface QPose {
  ph: number; gait: number; amp: number; bob: number; pitch: number; roll: number; yaw: number; px: number; py: number; rear: number;
  neck: number; head: number; headYaw: number; jaw: number; tail: number; ears: number; vel: number; paw: number; eye: number;
}
export const QREST: QPose = { ph: 0, gait: 0, amp: 0, bob: 0, pitch: 0, roll: 0, yaw: 0, px: 0, py: 0, rear: 0, neck: 0, head: 0, headYaw: 0, jaw: 0, tail: 0, ears: 0, vel: 0, paw: 0, eye: 1 };
export const GAIT = { stand: 0, walk: 1, trot: 2, canter: 3, gallop: 4 } as const;
// offsets for [LF, RF, LH, RH]
const GA = [
  { off: [0, 0, 0, 0], duty: 1, S: 0, lift: 0, bob: 0, pit: 0 },
  { off: [0.25, 0.75, 0, 0.5], duty: 0.72, S: 24, lift: 15, bob: 1.5, pit: 1.5 },
  { off: [0, 0.5, 0.5, 0], duty: 0.5, S: 32, lift: 22, bob: 4, pit: 1 },
  { off: [0.66, 0.33, 0.33, 0], duty: 0.42, S: 38, lift: 30, bob: 6.5, pit: 4 },
  { off: [0.62, 0.5, 0.12, 0], duty: 0.3, S: 48, lift: 36, bob: 10, pit: 7 },
];
export const QD = { bodyY: 119, fetlock: 20, hindX: -56, foreX: 52, foreZ: 18, hindZ: 20, upF: 54, loF: 50, upH: 58, loH: 50, neckLen: 22, headLen: 58 };
const fr = (x: number) => x - Math.floor(x);
export type LegId = 'LF' | 'RF' | 'LH' | 'RH';
export interface QLeg { hip: V3; knee: V3; ankle: V3; hoof: V3; swing: number }
export interface QSol {
  q: QPose; body: Frame; B: (x: number, y: number, z: number) => V3; legs: Record<LegId, QLeg>; neck: V3[]; headF: Frame; poll: V3; muzzle: V3;
  saddle: V3; tailRoot: V3; chest: V3; ang: Ang[]; j: Record<string, V3>;
}
export function solveQuadruped(q: QPose): QSol {
  const gi = Math.min(4, Math.max(0, Math.round(q.gait)));
  const G = GA[gi];
  const amp = q.amp;
  const bobv = G.bob * amp * (0.5 + 0.5 * Math.cos(4 * Math.PI * q.ph));
  const pitch = q.pitch - q.rear * 38 + G.pit * amp * Math.sin(2 * Math.PI * q.ph + 0.6);
  const origin0 = V(q.px, QD.bodyY + q.py + bobv - (q.rear > 0 ? q.rear * 6 : 0), 0);
  const pivot = V(QD.hindX + q.px, 0, 0);
  const origin = add(pivot, rot(sub(origin0, pivot), { pitch }));
  const ang: Ang[] = [{ pitch, roll: q.roll + Math.sin(2 * Math.PI * q.ph) * G.pit * amp * 0.25, yaw: q.yaw }];
  const body = frameOf(origin, ang);
  const B = (x: number, y: number, z: number) => fp(body, x, y, z);
  const restFoot: Record<LegId, V3> = { LF: V(QD.foreX, 0, -QD.foreZ), RF: V(QD.foreX, 0, QD.foreZ), LH: V(QD.hindX, 0, -QD.hindZ), RH: V(QD.hindX, 0, QD.hindZ) };
  const idx: Record<LegId, number> = { LF: 0, RF: 1, LH: 2, RH: 3 };
  const legs = {} as Record<LegId, QLeg>;
  (['LF', 'RF', 'LH', 'RH'] as LegId[]).forEach((id) => {
    const fore = id[1] === 'F', sd = id[0] === 'L' ? -1 : 1;
    const hip = fore ? B(QD.foreX - 2, -4, sd * 17) : B(QD.hindX + 2, 2, sd * 19);
    const u = fr(q.ph + G.off[idx[id]]);
    let x = 0, y = 0, sw = 0;
    if (gi > 0) {
      if (u < G.duty) { const s = u / G.duty; x = G.S * (1 - 2 * s); } else { const s = (u - G.duty) / (1 - G.duty), sm = s * s * (3 - 2 * s); x = -G.S + 2 * G.S * sm; y = G.lift * Math.sin(Math.PI * s); sw = Math.sin(Math.PI * s); }
    }
    let t = add(restFoot[id], V(x * amp + q.px, y * amp + QD.fetlock, 0));
    if (fore && q.rear > 0.01) {
      const folded = add(hip, rot(V(26, -40 + (id === 'LF' ? Math.sin(q.paw * 6.283) * 14 : 0), sd * 3), { pitch }));
      t = add(t, mul(sub(folded, t), q.rear));
    }
    if (fore && q.paw !== 0 && q.rear < 0.01 && id === 'LF') t = add(t, V(Math.max(0, Math.sin(q.paw * 6.283)) * 18, Math.max(0, Math.sin(q.paw * 6.283)) * 26, 0));
    const pole = fore ? V(1, 0, 0) : V(-1, 0, 0);
    const r = ik2(hip, t, fore ? QD.upF : QD.upH, fore ? QD.loF : QD.loH, pole);
    const pa = (25 + sw * 40 + q.rear * 20) * Math.PI / 180;
    legs[id] = { hip, knee: r.mid, ankle: r.end, hoof: add(r.end, V(Math.sin(pa) * 17, -Math.cos(pa) * 17, 0)), swing: sw };
  });
  // neck + head
  const nb = B(56, 16, 0);
  const rise = 54 + q.neck * 22 + q.rear * 10;
  const neck: V3[] = [nb];
  let cur = nb, a = rise;
  for (let i = 0; i < 4; i++) { const w = rot(V(Math.cos(a * Math.PI / 180) * QD.neckLen, Math.sin(a * Math.PI / 180) * QD.neckLen, 0), { yaw: q.headYaw * (i + 1) * 0.12 }); cur = add(cur, rot(w, ang[0])); neck.push(cur); a -= 7; }
  const hAng = a + 6 - 58 + q.head;
  const headF = frameOf(cur, [{ pitch: -hAng }, { yaw: q.headYaw * 0.7 }, ...ang]);
  const muzzle = fp(headF, QD.headLen, 0, 0);
  const sol: QSol = { q, body, B, legs, neck, headF, poll: cur, muzzle, saddle: B(6, 27, 0), tailRoot: B(-70, 14, 0), chest: B(60, 0, 0), ang, j: {} };
  sol.j = { pelvis: B(-60, 6, 0), withers: B(46, 24, 0), saddle: sol.saddle, poll: cur, muzzle, ...Object.fromEntries((['LF', 'RF', 'LH', 'RH'] as LegId[]).flatMap((k) => [['hip' + k, legs[k].hip], ['knee' + k, legs[k].knee], ['fetlock' + k, legs[k].ankle], ['hoof' + k, legs[k].hoof]])) };
  neck.forEach((p, i) => { sol.j['neck' + i] = p; });
  return sol;
}
export const QBONES: [string, string][] = [['pelvis', 'withers'], ['neck0', 'neck1'], ['neck1', 'neck2'], ['neck2', 'neck3'], ['neck3', 'neck4'], ['poll', 'muzzle'],
  ...(['LF', 'RF', 'LH', 'RH'] as LegId[]).flatMap((k) => [['hip' + k, 'knee' + k], ['knee' + k, 'fetlock' + k], ['fetlock' + k, 'hoof' + k]] as [string, string][]), ['pelvis', 'hipLH'], ['pelvis', 'hipRH'], ['withers', 'hipLF'], ['withers', 'hipRF']];
export const gaitPhase = (t: number, hz: number) => t * hz;
