// Reusable articulated humanoid rig (side-view, 2.5D-lit). Visual identity comes from a `HumanoidDesign` object, the
// skeleton/pose/IK/secondary-motion system is shared by every character. Cloth and hair use *pose history*
// (evaluating the clip at earlier times) so follow-through is exact and deterministic.
import React from 'react';
import { DEG, Vec, clamp, hash, lerp } from '../core/math';
import { Pose, PoseFn, Skeleton, computeSkeleton, propPoint, DIMS } from './skeleton';
import { edgeLine, f1, limbPath, ribbonPath, smoothLine } from './draw';

export interface HumanoidDesign {
  id: string;
  skin: string; skinShade: string; hair: string; hairStyle: 'short' | 'long' | 'none';
  jacket: string; jacketDark: string; trim: string; shirt: string; pants: string; pantsDark: string; shoe: string; sole: string;
  glow: string; // emissive accent colour
  hood: 'down' | 'up' | 'none';
  coat?: boolean; cape?: string; scarf?: string; backpack?: string; mask?: boolean; eyeGlow?: string;
  build: number; // limb thickness multiplier
}
export type PropKind = 'none' | 'flashlight' | 'staff';

export interface Placement { x: number; y: number; scale: number; facing: 1 | -1 }
/** convert a rig-space point to screen space */
export const toScreen = (p: Vec, pl: Placement): Vec => ({ x: pl.x + p.x * pl.scale * pl.facing, y: pl.y + p.y * pl.scale });

const rot = (p: Vec, deg: number): Vec => ({ x: p.x * Math.cos(deg * DEG) - p.y * Math.sin(deg * DEG), y: p.x * Math.sin(deg * DEG) + p.y * Math.cos(deg * DEG) });
const headPt = (sk: Skeleton, lx: number, ly: number): Vec => {
  const r = rot({ x: lx, y: ly }, sk.headAngle);
  return { x: sk.head.x + r.x, y: sk.head.y + r.y };
};
const torsoPt = (sk: Skeleton, lx: number, ly: number): Vec => {
  const r = rot({ x: lx, y: ly }, sk.upperAngle);
  return { x: sk.spine.x + r.x, y: sk.spine.y + r.y };
};

/** Follow-through chain: segment i samples the anchor `i*lag` frames in the past + treadmill drag. */
function chain(anchor: (s: Skeleton) => Vec, poseAt: PoseFn, t: number, n: number, lag: number, drag: number, grav: number, ripple: number, seed: number): Vec[] {
  const v = poseAt(t).v;
  const pts: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const tt = t - i * lag;
    const a = anchor(computeSkeleton(poseAt(tt)));
    const k = i / (n - 1 || 1);
    pts.push({
      x: a.x - v * i * lag * drag + Math.sin(t * 0.35 + i * 0.9 + seed) * ripple * k * k * 0.6,
      y: a.y + grav * i * (0.6 + k) + Math.cos(t * 0.3 + i * 1.1 + seed) * ripple * k,
    });
  }
  return pts;
}

const Limb: React.FC<{ a: Vec; b: Vec; wa: number; wb: number; fill: string; rim?: string; shade?: string }> = ({ a, b, wa, wb, fill, rim, shade }) => (
  <g>
    <path d={limbPath(a, b, wa, wb)} fill={fill} />
    {shade && <path d={edgeLine(a, b, wa * 0.78, wb * 0.78, -1)} stroke={shade} strokeWidth={Math.max(wa, wb) * 0.55} strokeLinecap="round" opacity={0.5} />}
    {rim && <path d={edgeLine(a, b, wa * 0.92, wb * 0.92, 1)} stroke={rim} strokeWidth={2.6} strokeLinecap="round" opacity={0.75} />}
  </g>
);

export const HumanoidRig: React.FC<{
  design: HumanoidDesign;
  poseAt: PoseFn;
  t: number; // local actor time (frames)
  prop?: PropKind;
  rim?: string;
  expression?: Partial<Pose>;
}> = ({ design: d, poseAt, t, prop = 'none', rim = '#9fc4ff', expression }) => {
  const pose = { ...poseAt(t), ...expression };
  const sk = computeSkeleton(pose);
  const B = d.build;
  const blinkPeriod = 96 + Math.floor(hash(d.id.length * 13) * 40);
  const bp = (t % blinkPeriod) / 5;
  const blink = bp < 1 ? Math.sin(bp * Math.PI) : 0;
  const eyeOpen = clamp(pose.eyes * (1 - blink * 0.95), 0.04, 1.5);

  const legDraw = (leg: Skeleton['lLeg'], toe: Vec, pitch: number, front: boolean) => (
    <g>
      <Limb a={leg.a} b={leg.b} wa={19 * B} wb={14 * B} fill={front ? d.pants : d.pantsDark} rim={front ? rim : undefined} shade={d.pantsDark} />
      <Limb a={leg.b} b={leg.c} wa={14 * B} wb={10.5 * B} fill={front ? d.pants : d.pantsDark} rim={front ? rim : undefined} shade={d.pantsDark} />
      <circle cx={leg.b.x} cy={leg.b.y} r={13.5 * B} fill={front ? d.pants : d.pantsDark} />
      <g transform={`translate(${f1(leg.c.x)} ${f1(leg.c.y)}) rotate(${f1(pitch)})`}>
        <path d="M-12,-11 L7,-12 L16,-4 Q40,-1 43,9 Q43,13 38,13 L-10,13 Q-15,13 -15,8Z" fill={front ? d.shoe : d.shoe} stroke="#00000055" strokeWidth={1} />
        <path d="M-15,8 L-15,9 Q-15,13 -10,13 L38,13 Q43,13 43,9 L43,7 L-15,7Z" fill={d.sole} />
        <path d="M-3,-6 L14,-3 M2,-10 L16,-5" stroke={d.glow} strokeWidth={1.6} opacity={0.8} />
        <path d="M-12,-11 L7,-12" stroke={rim} strokeWidth={2} opacity={front ? 0.7 : 0.2} />
      </g>
      <circle cx={toe.x} cy={toe.y} r={0} />
    </g>
  );
  const armDraw = (arm: Skeleton['lArm'], front: boolean) => (
    <g>
      <Limb a={arm.a} b={arm.b} wa={14.5 * B} wb={12.5 * B} fill={front ? d.jacket : d.jacketDark} rim={front ? rim : undefined} shade={d.jacketDark} />
      <Limb a={arm.b} b={arm.c} wa={12.5 * B} wb={10 * B} fill={front ? d.jacket : d.jacketDark} rim={front ? rim : undefined} shade={d.jacketDark} />
      <circle cx={arm.b.x} cy={arm.b.y} r={12.5 * B} fill={front ? d.jacket : d.jacketDark} />
      <Limb a={lerpV(arm.b, arm.c, 0.82)} b={arm.c} wa={11 * B} wb={10.5 * B} fill={d.trim} />
      <circle cx={arm.c.x + (arm.c.x - arm.b.x) * 0.1} cy={arm.c.y + (arm.c.y - arm.b.y) * 0.1} r={9 * B} fill={front ? d.skin : d.skinShade} />
    </g>
  );

  // ---- secondary motion ----
  const capeAnchor = (s: Skeleton) => lerpV(s.shoulder, s.neck, 0.2);
  const cape = d.cape ? chain(capeAnchor, poseAt, t, 9, 2.2, 0.55, 9, 14, 1) : null;
  const scarf = d.scarf ? chain((s) => lerpV(s.neck, s.shoulder, 0.3), poseAt, t, 7, 2.4, 0.7, 6, 9, 3) : null;
  const tail = d.coat ? chain((s) => lerpV(s.pelvis, s.spine, 0.1), poseAt, t, 7, 2, 0.45, 12, 8, 5) : null;
  const hairTail =
    d.hairStyle === 'long'
      ? chain((s) => headPt(s, -24, -14), poseAt, t, 6, 2, 0.5, 8, 6, 7)
      : d.hairStyle === 'short' && d.hood !== 'up'
        ? chain((s) => headPt(s, -26, -22), poseAt, t, 4, 2, 0.35, 3, 4, 9)
        : null;

  const mouthOpen = pose.mouth;
  const browF = -12 - 7 * pose.brow;
  const browB = -12 + 3 * pose.brow;

  return (
    <g>
      {/* far arm + far leg */}
      {armDraw(sk.lArm, false)}
      {legDraw(sk.lLeg, sk.lToe, pose.lAnk, false)}

      {/* cape / coat tail behind body */}
      {cape && (
        <g>
          <path d={ribbonPath(cape, cape.map((_, i) => 12 + i * 3.2))} fill={d.cape} opacity={0.97} />
          <path d={ribbonPath(cape, cape.map((_, i) => 3 + i * 0.6))} fill="#00000033" />
          <path d={smoothLine(cape.map((p) => ({ x: p.x, y: p.y })))} stroke={d.glow} strokeWidth={2} opacity={0.5} fill="none" />
        </g>
      )}
      {tail && <path d={ribbonPath(tail, tail.map((_, i) => 24 - i * 1.6))} fill={d.jacketDark} />}

      {/* backpack */}
      {d.backpack && (
        <g transform={`translate(${f1(sk.spine.x)} ${f1(sk.spine.y)}) rotate(${f1(sk.upperAngle)})`}>
          <rect x={-52} y={-52} width={34} height={86} rx={13} fill={d.backpack} />
          <rect x={-52} y={-52} width={34} height={86} rx={13} fill="none" stroke="#00000044" strokeWidth={2} />
          <rect x={-46} y={-6} width={22} height={7} rx={3} fill="#e8f1ff" opacity={0.85} />
          <rect x={-46} y={8} width={22} height={4} rx={2} fill="#e8f1ff" opacity={0.5} />
          <path d="M-52,-48 q-4,-8 4,-8" stroke={rim} strokeWidth={2.4} fill="none" opacity={0.6} />
        </g>
      )}

      {/* torso */}
      <g>
        <path d={limbPath(sk.pelvis, sk.spine, 27 * B, 28 * B)} fill={d.jacket} />
        <path d={limbPath(sk.spine, sk.shoulder, 28 * B, 25 * B)} fill={d.jacket} />
        <ellipse cx={sk.pelvis.x} cy={sk.pelvis.y + 6} rx={30 * B} ry={20 * B} fill={d.jacket} />
        <path d={edgeLine(sk.pelvis, sk.spine, 27 * B, 28 * B, -1) + ' ' + edgeLine(sk.spine, sk.shoulder, 28 * B, 25 * B, -1).replace('M', 'L')} stroke={d.jacketDark} strokeWidth={14} opacity={0.55} strokeLinecap="round" fill="none" />
        <path d={edgeLine(sk.pelvis, sk.spine, 26 * B, 27 * B, 1) + ' ' + edgeLine(sk.spine, sk.shoulder, 27 * B, 24 * B, 1).replace('M', 'L')} stroke={rim} strokeWidth={3} opacity={0.8} strokeLinecap="round" fill="none" />
        {/* centre zip / belt / trims */}
        <path d={`M${f1(lerp(sk.pelvis.x, sk.spine.x, 0.1) + 18)},${f1(lerp(sk.pelvis.y, sk.spine.y, 0.1))} L${f1(sk.shoulder.x + 17)},${f1(sk.shoulder.y + 8)}`} stroke={d.trim} strokeWidth={3} opacity={0.9} />
        <path d={limbPath(sk.pelvis, lerpV(sk.pelvis, sk.spine, 0.3), 29 * B, 29 * B)} fill={d.trim} opacity={0.9} />
        <circle cx={sk.spine.x + 14} cy={sk.spine.y + 6} r={4.5} fill={d.glow} opacity={0.9} />
      </g>
      {/* coat front panel for long coats */}
      {d.coat && (
        <path
          d={`M${f1(sk.pelvis.x - 26)},${f1(sk.pelvis.y)} L${f1(sk.pelvis.x + 28)},${f1(sk.pelvis.y)} L${f1(lerp(sk.rLeg.b.x, sk.lLeg.b.x, 0.3) + 24)},${f1(Math.max(sk.rLeg.b.y, sk.lLeg.b.y) + 36)} L${f1(lerp(sk.rLeg.b.x, sk.lLeg.b.x, 0.5) - 26)},${f1(Math.max(sk.rLeg.b.y, sk.lLeg.b.y) + 44)}Z`}
          fill={d.jacket}
          stroke={d.trim}
          strokeWidth={2.5}
        />
      )}

      {/* hood bunched on shoulders */}
      {d.hood !== 'none' && (
        <ellipse cx={torsoPt(sk, -14, d.hood === 'up' ? -60 : -56).x} cy={torsoPt(sk, -14, -56).y + 4} rx={24} ry={20} fill={d.jacketDark} transform={`rotate(${f1(sk.upperAngle)} ${f1(torsoPt(sk, -14, -56).x)} ${f1(torsoPt(sk, -14, -56).y)})`} />
      )}
      {scarf && (
        <g>
          <path d={ribbonPath(scarf, scarf.map((_, i) => 8 - i * 0.7))} fill={d.scarf} />
          <ellipse cx={sk.neck.x} cy={sk.neck.y + 4} rx={18} ry={13} fill={d.scarf} />
        </g>
      )}

      {/* neck */}
      <path d={limbPath(sk.shoulder, sk.head, 10.5 * B, 9.5 * B)} fill={d.skinShade} />

      {/* head */}
      {hairTail && (
        <path d={ribbonPath(hairTail, hairTail.map((_, i) => 11 - i * (d.hairStyle === 'long' ? 1.3 : 2.4)))} fill={d.hair} />
      )}
      <g transform={`translate(${f1(sk.head.x)} ${f1(sk.head.y)}) rotate(${f1(sk.headAngle)})`}>
        {/* back of skull / hair mass */}
        {d.hairStyle !== 'none' && d.hood !== 'up' && <ellipse cx={-6} cy={-6} rx={33} ry={35} fill={d.hair} />}
        {d.hood === 'up' && <path d="M-40,22 C-44,-30 -10,-54 22,-40 C40,-30 44,-6 34,12 L10,2 L-4,26Z" fill={d.jacketDark} />}
        {/* face profile */}
        <path
          d="M-20,-26 C8,-38 33,-27 34,-8 L36,-2 L44,8 L36,12 L37,18 L33,22 L34,28 C28,38 10,42 -8,36 C-26,30 -32,10 -29,-10 Z"
          fill={d.skin}
        />
        <path d="M-29,-10 C-32,10 -26,30 -8,36 C6,40 20,38 28,32 C14,38 -6,30 -14,12 C-18,2 -20,-10 -20,-26Z" fill={d.skinShade} opacity={0.55} />
        <path d="M34,-8 L36,-2 L44,8 L36,12" stroke={rim} strokeWidth={2.4} fill="none" opacity={0.75} strokeLinecap="round" />
        {/* ear */}
        <ellipse cx={-6} cy={6} rx={6.5} ry={9} fill={d.skinShade} />
        {/* eye */}
        <g transform="translate(19 -3)">
          <ellipse rx={7.2} ry={5.6 * eyeOpen + 0.5} fill="#f6f1ea" />
          <ellipse cx={1.8} cy={0.3} rx={3.7} ry={Math.min(4.2, 3.9 * eyeOpen + 0.4)} fill={d.eyeGlow ?? '#2a1b14'} />
          <circle cx={2.4} cy={0.4} r={1.9 * Math.min(1, eyeOpen + 0.2)} fill="#050505" />
          <circle cx={3.6} cy={-1.5} r={1.3} fill="#fff" opacity={eyeOpen > 0.3 ? 1 : 0} />
          {d.eyeGlow && <circle r={13} fill={d.eyeGlow} opacity={0.28} />}
          <path d={`M-8,${-5.6 * eyeOpen - 1} Q0,${-8 * eyeOpen - 2} 8,${-5 * eyeOpen - 0.5}`} stroke="#1a100c" strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </g>
        {/* brow */}
        <path d={`M8,${f1(browB)} Q20,${f1((browB + browF) / 2 - 3)} 31,${f1(browF)}`} stroke={d.hairStyle === 'none' ? '#222' : d.hair} strokeWidth={3.4} strokeLinecap="round" fill="none" />
        {/* mouth */}
        {!d.mask ? (
          <g transform="translate(29 21)">
            <path d={`M-9,${f1(0.5 + mouthOpen * 1.2)} Q0,${f1(2 + mouthOpen * 5)} 6,${f1(-1 + mouthOpen * 1.5)}`} stroke="#5a2a28" strokeWidth={2.6} fill="none" strokeLinecap="round" />
            {mouthOpen > 0.25 && <path d={`M-8,1 Q0,${f1(2 + mouthOpen * 12)} 5,0 Q0,3 -8,1Z`} fill="#3a0f10" />}
          </g>
        ) : (
          <path d="M-22,12 C0,10 24,14 40,12 L36,30 C28,40 10,44 -8,38 C-20,32 -26,20 -22,12Z" fill={d.jacketDark} stroke={d.trim} strokeWidth={1.6} />
        )}
        {/* cheek shading + nose shadow */}
        <ellipse cx={18} cy={14} rx={9} ry={5} fill="#ff7a6a" opacity={0.12} />
        {/* fringe */}
        {d.hairStyle !== 'none' && d.hood !== 'up' && (
          <path d="M-26,-14 C-26,-40 18,-46 34,-22 C28,-30 20,-32 12,-27 C16,-24 8,-20 4,-26 C0,-20 -8,-18 -12,-22 C-18,-18 -22,-14 -26,-14Z" fill={d.hair} />
        )}
        {d.hood === 'up' && (
          <path d="M-36,-2 C-34,-44 14,-58 40,-30 C44,-22 40,-14 38,-8 C28,-26 14,-30 0,-22 C-14,-16 -24,-8 -36,-2Z" fill={d.jacket} stroke={d.trim} strokeWidth={2.2} />
        )}
        {d.hood === 'up' && <path d="M38,-8 C44,-22 40,-30 40,-30" stroke={rim} strokeWidth={2.4} fill="none" opacity={0.7} />}
        {d.hairStyle !== 'none' && d.hood !== 'up' && <path d="M-26,-14 C-26,-40 18,-46 34,-22" stroke={rim} strokeWidth={2.2} fill="none" opacity={0.45} />}
      </g>

      {/* near leg */}
      {legDraw(sk.rLeg, sk.rToe, pose.rAnk, true)}
      {/* near arm + prop */}
      {prop === 'staff' && (
        <g transform={`translate(${f1(sk.propBase.x)} ${f1(sk.propBase.y)}) rotate(${f1(90 - sk.propAngle)})`}>
          <rect x={-70} y={-3.8} width={290} height={7.6} rx={3.8} fill="#3a2a1c" />
          <rect x={-70} y={-3.8} width={290} height={2.4} rx={1.2} fill="#ffffff" opacity={0.18} />
          {[0, 60, 150].map((o) => (
            <rect key={o} x={o} y={-6} width={9} height={12} rx={2} fill={d.trim} />
          ))}
          <path d="M218,0 C224,-26 252,-32 262,-12 C254,-4 252,4 262,12 C252,32 224,26 218,0Z" fill={d.trim} />
          <circle cx={244} cy={0} r={11} fill="#fff" />
          <circle cx={244} cy={0} r={30} fill={d.glow} opacity={0.35} />
        </g>
      )}
      {prop === 'flashlight' && (
        <g transform={`translate(${f1(sk.propBase.x)} ${f1(sk.propBase.y)}) rotate(${f1(90 - sk.propAngle)})`}>
          <rect x={-8} y={-9} width={42} height={18} rx={6} fill="#2b2f3a" />
          <rect x={26} y={-12} width={14} height={24} rx={4} fill="#444b5c" />
          <rect x={-6} y={-9} width={34} height={4} rx={2} fill="#ffffff" opacity={0.25} />
          <ellipse cx={40} cy={0} rx={4} ry={10} fill="#fff7d6" />
        </g>
      )}
      {armDraw(sk.rArm, true)}
    </g>
  );
};
const lerpV = (a: Vec, b: Vec, t: number): Vec => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

// ---------------- designs ----------------
/** PROVISIONAL showcase design for the recurring viewer avatar. Not an owner-approved canonical design. */
export const viewerDesign: HumanoidDesign = {
  id: 'viewer-provisional-v0',
  skin: '#f0bd97', skinShade: '#cf9170', hair: '#17121c', hairStyle: 'short',
  jacket: '#f2a72c', jacketDark: '#b9720f', trim: '#2f3a52', shirt: '#2a2f45', pants: '#334467', pantsDark: '#222d49',
  shoe: '#f2efe8', sole: '#d9d4c8', glow: '#58f0e6', hood: 'down', backpack: '#1f7f86', build: 1,
};
/** Generic protector stand-in used only to demonstrate combat clips. NOT any registry character. */
export const wardenStandIn: HumanoidDesign = {
  id: 'warden-standin',
  skin: '#d9a98a', skinShade: '#a8775c', hair: '#101018', hairStyle: 'none',
  jacket: '#243a78', jacketDark: '#131f4a', trim: '#e9bf66', shirt: '#101830', pants: '#1a2550', pantsDark: '#0e1432', shoe: '#2b2018', sole: '#14100c',
  glow: '#8fe9ff', hood: 'up', coat: true, cape: '#15235a', mask: true, eyeGlow: '#8fe9ff', build: 1.08,
};
export const _dims = DIMS;
export const _pp = propPoint;
