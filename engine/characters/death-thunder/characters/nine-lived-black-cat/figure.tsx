// NINE-LIVED BLACK CAT — quadruped rig (spine loft, 4 IK legs w/ hock/wrist, tail chain, expressive head) + signature VFX.
import React from 'react';
import { DEG, Pose, TAU, V3, add, clamp, ease, euler, hash, lerp, madd, mul, norm, proj, projVec, smooth, spline3, sub, v3, ik3, n1 } from '../../runtime/core';
import { DrawCtx, Glow, Layered, Part, makeCtx, mesh, ringsAlong, tube, pathOf } from '../../runtime/draw';
import { mat } from '../../runtime/style';
import { Lightning, Particles, Shock, TargetProxy, flash } from '../../runtime/vfx';
import type { AbilityDef, RenderOutput, ResolvedProps, Socket } from '../../runtime/types';
import { CAT_CLIPS } from './clips';

export const CM = {
  fur: mat('fur', '#1a1b2e', { shade: '#0a0a15', light: '#2a3166', outline: '#03030a', rim: '#7fb4ff', deep: '#05050c' }),
  furL: mat('furL', '#22243d', { shade: '#0e0e1c', light: '#323a76', outline: '#03030a', rim: '#8fc0ff', deep: '#06060e' }),
  ear: mat('ear', '#5a2f66', { shade: '#2b1536', light: '#a064b0', outline: '#10061a' }),
  gold: mat('cgold', '#d8b25a', { shade: '#7a5a22', light: '#fff0b0', outline: '#2a1c06' }),
  pad: mat('pad', '#4a2b58', { shade: '#27143a', light: '#82508f', outline: '#10061a' }),
};
const SPIRIT = '#7cf3ff', LIFE = '#9cf7ff', GOLD = '#ffd45a';
interface Ex { eyeO: number; pup: number; slant: number; eU: number; eS: number; jaw: number; whisk: number; puff: number; glow: number; eye: string; squint: number }
export const CAT_EXPR: Record<string, Ex> = {
  neutral: { eyeO: 1, pup: 0.45, slant: 0, eU: 1, eS: 0.3, jaw: 0, whisk: 0, puff: 0, glow: 1, eye: '#ffd23c', squint: 0 },
  angry: { eyeO: 0.8, pup: 0.15, slant: 1, eU: 0.1, eS: 1, jaw: 0.85, whisk: 1, puff: 0.2, glow: 1.4, eye: '#ffb02e', squint: 0.2 },
  fearful: { eyeO: 1.3, pup: 1, slant: -0.7, eU: 0, eS: 1, jaw: 0.2, whisk: 0, puff: 0.5, glow: 0.9, eye: '#e6ff6a', squint: 0 },
  confident: { eyeO: 0.6, pup: 0.4, slant: 0.35, eU: 1, eS: 0.1, jaw: 0, whisk: 0.4, puff: 0, glow: 1.2, eye: '#ffe14d', squint: 0.35 },
  surprised: { eyeO: 1.4, pup: 0.9, slant: -0.3, eU: 1, eS: 0, jaw: 0.35, whisk: 1, puff: 0.15, glow: 1.3, eye: '#fff07a', squint: 0 },
  exhausted: { eyeO: 0.35, pup: 0.6, slant: -0.5, eU: 0.05, eS: 0.7, jaw: 0.1, whisk: 0, puff: 0, glow: 0.5, eye: '#c9a22c', squint: 0.5 },
  injured: { eyeO: 0.55, pup: 0.75, slant: -0.4, eU: 0.15, eS: 0.8, jaw: 0.25, whisk: 0, puff: 0, glow: 0.7, eye: '#d8b030', squint: 0.3 },
  mischievous: { eyeO: 0.7, pup: 0.35, slant: 0.5, eU: 1, eS: 0.5, jaw: 0.3, whisk: 0.7, puff: 0, glow: 1.5, eye: '#9dff6a', squint: 0.45 },
};

const BODY_HB = 24;
export const CAT_ABILITIES: AbilityDef[] = [
  { id: 'life-sacrifice', name: 'Life Sacrifice', clip: 'life_sacrifice', duration: 90, lore: 'proposed', summary: 'The cat spends one of its nine spectral lives; the symbol flies to an ally and blooms into a warding dome.' },
  { id: 'protective-teleport', name: 'Protective Teleportation', clip: 'protective_teleport', duration: 74, lore: 'proposed', summary: 'The cat dissolves into spectral smoke and re-forms between the ally and the threat.' },
  { id: 'supernatural-luck', name: 'Supernatural Luck', clip: 'supernatural_luck', duration: 90, lore: 'proposed', summary: 'Lucky charms orbit the cat; an incoming curse bends away, shattering against a golden clover ward.' },
];
const WARD = v3(70, 0, 0);

function lifeGlyph(x: number, y: number, s: number, on: boolean, fr: number, k: number, glow: number, id: string) {
  const fl = Math.sin(fr * 0.25 + k * 1.7) * 0.5;
  return (
    <g key={id} transform={`translate(${n1(x)} ${n1(y)}) scale(${n1(s)})`}>
      {on && <Glow id={id} x={0} y={0} r={3.3 * glow} color={LIFE} a={0.8} />}
      <path d={`M0 ${-3.1 - fl * 0.4}C1.8 -1.2 2.3 0.2 1.5 1.6C0.9 2.6 -0.9 2.6 -1.5 1.6C-2.3 0.2 -1.8 -1.2 0 ${-3.1 - fl * 0.4}Z`} fill={on ? '#eaffff' : 'none'} stroke={on ? SPIRIT : '#3c4a6a'} strokeWidth={0.32} fillOpacity={on ? 0.92 : 0} opacity={on ? 1 : 0.8} />
      <path d="M0 2.7V4.4M-1 3.6H1" stroke={on ? SPIRIT : '#3c4a6a'} strokeWidth={0.32} strokeLinecap="round" />
      {on && <circle cx={0} cy={0.2} r={0.55} fill="#7cf3ff" />}
    </g>
  );
}

export function renderCat(p: ResolvedProps): RenderOutput {
  const ctx = makeCtx(p, 0.32);
  const view = ctx.view, P = (v: V3) => proj(v, view);
  const ex = CAT_EXPR[p.expression];
  const base: Pose = { ...CAT_CLIPS[p.clip].pose(p.t) };
  const dmg = p.damage, fr = p.frame;
  const lives = clamp(p.extra.lives ?? 9, 0, 9);
  if (dmg > 0) { base.pitch += dmg * 4; base.hp += dmg * 8; base.neck -= dmg * 8; }
  const pose = base;
  const puff = clamp(pose.puff + ex.puff);
  const claws = p.weapon === 'drawn' ? clamp(pose.claw) : 0;
  const parts: Part[] = [];
  const center = v3(pose.rx, BODY_HB + pose.ry, pose.rz);
  const B = (v: V3) => add(center, euler(v, pose.yaw, pose.pitch, 0));
  const spY = (s: number) => pose.arch * 0.35 * (1 - s * s);
  const spZ = (s: number) => pose.bend * 0.17 * (s + 1);
  const spineLocal = (s: number) => v3(s * 19, spY(s), spZ(s));
  const ss = [-1.15, -0.8, -0.4, 0, 0.4, 0.8, 1].map(spineLocal);
  const spineW = ss.map(B);
  const neckBase = spineW[6];
  const bodyFwd = euler(v3(1, 0, 0), pose.yaw, pose.pitch, 0);
  const nAng = pose.pitch * 0.55 - pose.neck;
  const neckDir = euler(v3(1, 0, 0), pose.yaw + pose.hy * 0.4, nAng, 0);
  const headC = add(add(neckBase, mul(neckDir, 9.5)), v3(0, 0, 0));
  const hf = { yaw: pose.yaw + pose.hy, pitch: pose.pitch * 0.25 + pose.hp, roll: pose.bend * 0.2 + pose.hr };
  const HL = (x: number, y: number, z: number) => add(headC, euler(v3(x, y, z), hf.yaw, hf.pitch, hf.roll));
  const HN = (x: number, y: number, z: number) => projVec(euler(norm(v3(x, y, z)), hf.yaw, hf.pitch, hf.roll), view);
  const hUp = euler(v3(0, 1, 0), hf.yaw, hf.pitch, hf.roll);
  const hd = P(headC).d;

  // ----- body (spine + neck loft)
  const bp = spline3([...spineW, madd(neckBase, neckDir, 5), madd(neckBase, neckDir, 9)], 4);
  const RU = [5.2, 7, 8, 7.4, 6.8, 6.6, 5.4, 4.2, 3.6], RV = [4.4, 5.8, 6.6, 6.2, 5.6, 5.6, 4.6, 3.8, 3.4];
  const pf = (a: number[], i: number, n: number) => { const x = (i / (n - 1)) * (a.length - 1), k = Math.min(a.length - 2, Math.floor(x)); return lerp(a[k], a[k + 1], x - k); };
  const sc = 1 + puff * 0.32;
  const bRings = ringsAlong(bp, (i, n) => pf(RU, i, n) * sc, (i, n) => pf(RV, i, n) * sc, hUp.y > 0 ? v3(0, 1, 0) : v3(0, 1, 0));
  const body = mesh(bRings, ctx, { mat: CM.fur, sides: 14, capStart: true, edge: { color: '#02020a', w: 0.05, a: 0.12 }, ow: 0.34 });
  const bd = P(center).d;
  parts.push({ d: bd, el: body.el });
  // fur tufts when puffed
  if (puff > 0.15) {
    const tf: string[] = [];
    for (let k = 0; k < 16; k++) {
      const r = bRings[Math.floor(3 + hash(k) * (bRings.length - 8))];
      const a = hash(k + 40) * Math.PI * 2;
      const o = add(r.c, add(mul(r.u, Math.cos(a) * r.ru * sc), mul(r.v, Math.sin(a) * r.rv * sc)));
      const tip = add(o, mul(norm(sub(o, r.c)), 2.6 * puff + 0.8));
      tf.push(pathOf([P(o), P(tip)]));
    }
    parts.push({ d: bd + 0.5, el: <path d={tf.join('')} stroke="#4a559e" strokeWidth={0.4} strokeLinecap="round" opacity={0.7} /> });
  }

  // ----- legs
  const legs: { side: 1 | -1; front: boolean; x: number; y: number }[] = [
    { side: 1, front: true, x: pose.flx, y: pose.fly }, { side: -1, front: true, x: pose.frx, y: pose.fry },
    { side: 1, front: false, x: pose.hlx, y: pose.hly }, { side: -1, front: false, x: pose.hrx, y: pose.hry },
  ];
  const pawPos: Record<string, V3> = {};
  const bones: [V3, V3][] = [];
  const joints: V3[] = [];
  for (const L of legs) {
    const s = L.front ? 0.78 : -0.78;
    const zOff = (L.front ? 4.3 : 4.9) * L.side * (1 + 0.15 * 0);
    const attach = B(v3(s * 19, spY(s) - 2.4, spZ(s) + zOff));
    const pawT = v3(pose.rx + L.x, Math.max(0, L.y) + 1.2 + pose.lift, pose.rz + zOff * 1.0 + 0);
    const sp = L.front ? v3(-1, 0.1, 0) : v3(1, 0, 0);
    let pts: V3[];
    if (L.front) {
      const wr = add(pawT, v3(-0.9, 3.8, 0));
      const k = ik3(attach, wr, 9.6, 9.2, sp);
      pts = [attach, k.mid, k.end, pawT];
    } else {
      const hk = add(pawT, v3(-3.4, 7.2, 0));
      const k = ik3(attach, hk, 10.8, 10.2, sp);
      pts = [attach, k.mid, k.end, pawT];
    }
    const r = L.front ? [3.0, 2.0, 1.3, 1.7] : [4.4, 2.4, 1.3, 1.7];
    const t = tube(pts, r, CM.furL, ctx, { ow: 0.3, sub: 3 });
    const pawEl: React.ReactNode[] = [];
    const pp = P(pawT);
    pawEl.push(<ellipse key="paw" cx={pp.x + 0.6} cy={pp.y + 0.3} rx={2.5} ry={1.8} fill={'#171829'} stroke={CM.fur.outline} strokeWidth={0.3} />);
    if (claws > 0.3) for (let c = -1; c <= 1; c++) {
      const q = P(add(pawT, v3(2.2 * claws, -0.3, c * 0.9)));
      pawEl.push(<path key={'c' + c} d={`M${n1(pp.x + 1)} ${n1(pp.y + c * 0.7)}L${n1(q.x + 1.6)} ${n1(q.y + c * 0.6)}`} stroke="#eaf6ff" strokeWidth={0.38} strokeLinecap="round" />);
    }
    parts.push({ d: t.d + (L.front ? 1.5 : -0.5), el: <g>{t.el}{pawEl}</g> });
    const key = (L.front ? 'pawF' : 'pawH') + (L.side > 0 ? 'L' : 'R');
    pawPos[key] = pawT;
    bones.push([pts[0], pts[1]], [pts[1], pts[2]], [pts[2], pts[3]]);
    joints.push(...pts);
  }

  // ----- tail
  const tailBase = B(v3(-19.5, spY(-1) + 1.5, spZ(-1)));
  let td = euler(v3(-1, 0, 0), pose.yaw, pose.pitch, 0);
  const tp: V3[] = [tailBase];
  let ang = -pose.tl + 90 - 90;
  const NT = 9;
  for (let k = 1; k <= NT; k++) {
    ang += pose.tc * 57 * (k / NT) * 1.0;
    const sway = Math.sin(fr * 0.11 - k * 0.7 + pose.gv) * pose.tw * 9 * (k / NT);
    const dirk = euler(v3(-1, 0, 0), pose.yaw + sway + pose.tside, pose.pitch * 0.3 + (pose.tl - 8) * (1 - k / NT * 0.2) * 0 + (-ang * 0 + 0), 0);
    const up = euler(dirk, 0, (pose.tl * 0.9) - k * 3 + (pose.tc * 160 * k) / NT * 0.7 - 20, 0);
    td = up;
    tp.push(add(tp[k - 1], mul(norm(td), 3.6 * (1 + puff * 0.1))));
  }
  const tail = tube(spline3(tp, 2), spline3(tp, 2).map((_, i, a) => (1.7 + puff * 1.4) * (1 - (i / (a.length - 1)) * 0.38)), CM.fur, ctx, { ow: 0.32, sub: 1 });
  parts.push({ d: bd - 4, el: tail.el });
  const tailTip = tp[tp.length - 1];

  // ----- head
  const hRU = [2.4, 5.8, 6.6, 6, 4.4, 2.4], hRV = [2.6, 6, 7, 6.4, 4.6, 2.6];
  const hc = [-5, -1.5, 1.8, 4.6, 7.3, 9.2].map((x, i) => HL(x, i > 3 ? -1.2 - (i - 3) * 0.5 : 0, 0));
  const hr = ringsAlong(spline3(hc, 3), (i, n) => pf(hRU, i, n) * (1 + puff * 0.15), (i, n) => pf(hRV, i, n) * (1 + puff * 0.15), hUp);
  const head = mesh(hr, ctx, { mat: CM.fur, sides: 14, capStart: true, capEnd: true, ow: 0.32, edge: { color: '#02020a', w: 0.05, a: 0.1 } });
  parts.push({ d: hd, el: head.el });
  // ears
  const eL = clamp(pose.eU * 0.6 + ex.eU * 0.4);
  for (const s of [1, -1] as const) {
    const out = lerp(0.35, 1.05, ex.eS * 0.6 + pose.eS * 0.4);
    const tipDir = norm(v3(lerp(-1.0, -0.15, eL) - 0.1 * out, lerp(0.1, 1, eL), s * lerp(0.7, 0.5 + 0.35 * out, eL)));
    const b0 = HL(-1.5, 5.2, s * 1.2), b1 = HL(-3.2, 4.2, s * 5.8), tipP = add(HL(-2.4, 5.4, s * 3.6), mul(euler(tipDir, hf.yaw, hf.pitch, hf.roll), 7.4));
    const ip = add(HL(-2.4, 5.2, s * 3.6), mul(euler(tipDir, hf.yaw, hf.pitch, hf.roll), 5.2));
    const A = P(b0), Bq = P(b1), T = P(tipP), I = P(ip), M = P(HL(-2.3, 5, s * 3.4));
    parts.push({ d: hd - 0.2, el: (
      <g>
        <path d={`M${n1(A.x)} ${n1(A.y)}Q${n1((A.x + T.x) / 2 + 0.6)} ${n1((A.y + T.y) / 2)} ${n1(T.x)} ${n1(T.y)}Q${n1((Bq.x + T.x) / 2 - 0.6)} ${n1((Bq.y + T.y) / 2)} ${n1(Bq.x)} ${n1(Bq.y)}Z`} fill="#252849" stroke={CM.fur.outline} strokeWidth={0.34} strokeLinejoin="round" />
        <path d={`M${n1(M.x)} ${n1(M.y)}L${n1(I.x)} ${n1(I.y)}`} stroke="#8a4a9c" strokeWidth={1.1} strokeLinecap="round" opacity={0.85} />
        <path d={`M${n1(A.x)} ${n1(A.y)}Q${n1((A.x + T.x) / 2 + 0.6)} ${n1((A.y + T.y) / 2)} ${n1(T.x)} ${n1(T.y)}`} stroke="#4a559e" strokeWidth={0.4} fill="none" opacity={0.55 * p.lighting.rimStrength} />
      </g>
    ) });
  }
  // collar + moon charm
  {
    const r = bRings[bRings.length - 5];
    const loop: V3[] = [];
    for (let k = 0; k <= 14; k++) { const a = (k / 14) * TAU; loop.push(add(r.c, add(mul(r.u, Math.cos(a) * (r.ru + 0.5)), mul(r.v, Math.sin(a) * (r.rv + 0.5))))); }
    const col = tube(loop, loop.map(() => 0.85), CM.pad, ctx, { ow: 0.18, sub: 1 });
    parts.push({ d: P(r.c).d + 1.3, el: col.el });
    const ch = add(r.c, add(mul(r.u, -(r.ru + 0.6)), mul(norm(sub(bp[bp.length - 1], bp[bp.length - 8])), 0.3)));
    const q = P(ch);
    parts.push({ d: P(r.c).d + 2.4, el: <g transform={`translate(${n1(q.x)} ${n1(q.y)})`}><Glow id={`${ctx.uid}ch`} x={0} y={0} r={3.3} color={GOLD} a={0.45 * p.lighting.glow} /><path d="M0.8 -1.6A2 2 0 1 0 0.8 1.7A1.5 1.5 0 1 1 0.8 -1.6Z" fill="#ffe08a" stroke="#6a4a12" strokeWidth={0.22} /></g> });
  }
  // face overlay
  const ov: React.ReactNode[] = [];
  const bgf = HN(1, 0, 0).z;
  const cen = P(HL(6, 0, 0));
  const jaw = clamp(pose.jaw + ex.jaw);
  for (const s of [1, -1] as const) {
    const nrm = HN(0.7, 0.1, s * 0.7);
    if (nrm.z < 0.06) continue;
    const q = P(HL(5.7, 1.9, s * 3.9));
    const inward = Math.sign(cen.x - q.x) || 1;
    const op = clamp(pose.eyeO * ex.eyeO * (1 - pose.blink * 0.0) * (1 - p.damage * 0.2), 0.04, 1.5);
    const blink = (fr % 96) > 92 ? 0.1 : 1;
    const f = Math.max(0.3, nrm.z);
    const rx = 2.35 * f, ry = Math.max(0.35, 2.9 * op * blink * (1 - ex.squint * 0.45));
    const ang = inward * ex.slant * 16;
    const pw = clamp(pose.pup * 0 + ex.pup, 0.08, 1) * rx * 0.9;
    ov.push(
      <g key={'e' + s} transform={`translate(${n1(q.x)} ${n1(q.y)}) rotate(${ang})`}>
        <Glow id={`${ctx.uid}ey${s}`} x={0} y={0} r={7.5 * ex.glow * p.lighting.glow * f} color={ex.eye} a={0.5} />
        <ellipse rx={rx + 0.35} ry={ry + 0.35} fill="#05050c" />
        <ellipse rx={rx} ry={ry} fill={ex.eye} />
        <ellipse rx={rx} ry={ry} fill="#fff6c0" opacity={0.35} transform={`translate(0 ${-ry * 0.3}) scale(0.7 0.55)`} />
        <ellipse rx={pw} ry={ry * 0.95} fill="#05050c" />
        <circle cx={-rx * 0.32} cy={-ry * 0.38} r={0.62} fill="#fff" opacity={0.95} />
        {ex.squint > 0.25 && <path d={`M${-rx - 0.5} ${-ry * 0.15}Q0 ${-ry * 1.1} ${rx + 0.5} ${-ry * 0.15}L${rx + 0.5} ${-ry - 0.8}L${-rx - 0.5} ${-ry - 0.8}Z`} fill="#13142a" opacity={0.95} />}
      </g>,
    );
  }
  if (bgf > 0.05) {
    const nq = P(HL(9.6, -1.1, 0));
    ov.push(<path key="nose" d={`M${n1(nq.x - 1.3 * bgf)} ${n1(nq.y - 0.5)}Q${n1(nq.x)} ${n1(nq.y - 1.2)} ${n1(nq.x + 1.3 * bgf)} ${n1(nq.y - 0.5)}Q${n1(nq.x)} ${n1(nq.y + 1.1)} ${n1(nq.x - 1.3 * bgf)} ${n1(nq.y - 0.5)}Z`} fill="#c97aa8" stroke="#2a1030" strokeWidth={0.22} />);
    const m0 = P(HL(9.3, -1.9, 0));
    const mo = P(HL(8.2, -2.6 - jaw * 3.2, 0));
    ov.push(<path key="mouth" d={`M${n1(m0.x)} ${n1(m0.y)}L${n1(mo.x)} ${n1(mo.y)}`} stroke="#02020a" strokeWidth={0.35 + jaw * 1.8} strokeLinecap="round" />);
    for (const s of [1, -1]) {
      const a = P(HL(8.4, -2.3, s * 1.2)), b = P(HL(6.6, -3.3 - jaw * 2.2, s * 3.4));
      ov.push(<path key={'mm' + s} d={`M${n1(a.x)} ${n1(a.y)}Q${n1((a.x + b.x) / 2)} ${n1((a.y + b.y) / 2 + 0.7 + jaw)} ${n1(b.x)} ${n1(b.y)}`} stroke="#02020a" strokeWidth={0.35} fill="none" />);
    }
    if (jaw > 0.45) for (const s of [1, -1]) { const f1 = P(HL(8.6, -2.5, s * 1.4)); ov.push(<path key={'fg' + s} d={`M${n1(f1.x)} ${n1(f1.y)}l${n1(0.3 * s)} ${n1(1.6 + jaw)}`} stroke="#f4f8ff" strokeWidth={0.5} strokeLinecap="round" />); }
  }
  // whiskers
  const wh = clamp(pose.whisk + ex.whisk);
  for (const s of [1, -1] as const) {
    if (HN(0.6, 0, s).z < -0.5) continue;
    for (let k = 0; k < 3; k++) {
      const o = HL(8.1, -1.8 - k * 0.45, s * 2.4);
      const e = HL(6.8 + wh * 2.4, -2.4 - k * 1.5 + wh * 1.2, s * (9.5 - wh * 0.8));
      const m = add(lerp3m(o, e, 0.55), v3(0, 0.8 - wh * 0.8, 0));
      const A = P(o), M = P(m), E = P(e);
      ov.push(<path key={'w' + s + k} d={`M${n1(A.x)} ${n1(A.y)}Q${n1(M.x)} ${n1(M.y)} ${n1(E.x)} ${n1(E.y)}`} stroke="#c8d6ff" strokeWidth={0.2} fill="none" opacity={0.85} strokeLinecap="round" />);
    }
  }
  if (dmg > 0.2) for (let k = 0; k < 3; k++) {
    const a = P(B(v3(-6 + k * 4.5, 3, 6.2)));
    const b = P(B(v3(-3 + k * 4.5, -3.5, 6.4)));
    parts.push({ d: bd + 5, el: <path d={`M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`} stroke="#d8f2ff" strokeWidth={0.28} opacity={clamp(dmg * 1.6) * 0.8} /> });
  }
  parts.push({ d: hd + 2, el: <g>{ov}</g> });

  // ----- nine lives halo
  const haloC = v3(pose.rx - 2, 44 + pose.ry * 0.5 + Math.sin(fr * 0.05) * 1.2, pose.rz);
  const lifeNodes: { d: number; el: React.ReactNode; back: boolean }[] = [];
  const at = p.abilityT;
  const aid = p.ability?.id;
  const sacIdx = Math.max(0, Math.round(lives) - 1);
  if (p.weapon !== 'absent') {
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU + fr * 0.012;
      const pos = add(haloC, v3(Math.cos(a) * 24, Math.sin(a * 2 + k) * 1.5, Math.sin(a) * 24));
      let on = k < Math.round(lives);
      let sz = 1;
      let q = P(pos);
      if (aid === 'life-sacrifice' && at !== null && k === sacIdx && on) {
        const u = clamp((at - 30) / 26);
        const dst = add(WARD, v3(0, 30, 0));
        const e = ease.inOutCubic(u);
        const fp = v3(lerp(pos.x, dst.x, e), lerp(pos.y, dst.y, e) + Math.sin(e * Math.PI) * 18, lerp(pos.z, dst.z, e));
        if (at >= 30) { q = P(fp); sz = 1 + Math.sin(e * Math.PI) * 0.8; if (u >= 1) on = false; }
        if (at >= 30 && at < 56) lifeNodes.push({ d: q.d + 50, back: false, el: <g key={'tr'}>{Particles(ctx, { origin: fp, count: 20, seed: 3, t: at - 30, spawn: 26, life: 14, speed: 0.15, spread: 1, size: 0.8, color: LIFE, color2: '#fff', a: 0.9 })}</g> });
      }
      lifeNodes.push({ d: q.d, back: q.d < 0, el: lifeGlyph(q.x, q.y, 0.95 * sz * (0.8 + 0.2 * clamp(q.d / 24 + 0.5)), on, fr, k, p.lighting.glow, `${ctx.uid}lf${k}`) });
    }
  }
  const lifeBack = lifeNodes.filter((n) => n.back), lifeFront = lifeNodes.filter((n) => !n.back);

  // ----- abilities
  const back: React.ReactNode[] = [], front: React.ReactNode[] = [];
  const g = p.lighting.glow;
  const wardFront = P(WARD).d > 0;
  if (at !== null && aid) {
    const showWard = p.targetProxy;
    const ward = (alpha: number) => (showWard ? TargetProxy(ctx, WARD, 62, { alpha }) : null);
    if (aid === 'life-sacrifice') {
      (wardFront ? front : back).push(<g key="w">{ward(0.4)}</g>);
      const u = clamp((at - 56) / 18);
      if (u > 0) {
        const dc = add(WARD, v3(0, 31, 0));
        const R = 42 * ease.outBack(u);
        const hexes: string[] = [];
        for (let a = 0; a < 3; a++) for (let b = 0; b < 8; b++) {
          const th = (b / 8) * TAU + a * 0.4, ph = (a + 0.5) / 3.2 * Math.PI / 2;
          const q1 = P(add(dc, v3(Math.cos(th) * Math.cos(ph) * R, Math.sin(ph) * R, Math.sin(th) * Math.cos(ph) * R)));
          const q2 = P(add(dc, v3(Math.cos(th + 0.78) * Math.cos(ph + 0.35) * R, Math.sin(ph + 0.35) * R, Math.sin(th + 0.78) * Math.cos(ph + 0.35) * R)));
          hexes.push(pathOf([q1, q2]));
        }
        const c0 = P(dc);
        const fade = 1 - smooth(78, 90, at) * 0.5;
        front.push(<g key="dome" opacity={fade}>
          <ellipse cx={c0.x} cy={c0.y} rx={R} ry={R * 0.97} fill="#7cf3ff" opacity={0.1 * g} stroke={SPIRIT} strokeWidth={0.5} strokeOpacity={0.8} />
          <path d={hexes.join('')} stroke="#cffaff" strokeWidth={0.28} fill="none" opacity={0.7} />
          <Glow id={`${ctx.uid}dg`} x={c0.x} y={c0.y} r={R * 1.15} color={SPIRIT} a={0.25 * g} />
        </g>);
        front.push(Shock(ctx, { center: v3(WARD.x, 0.3, 0), t: at - 56, dur: 18, maxR: 50, color: SPIRIT, width: 0.5 }));
      }
      const burst = flash(at, 30, 6);
      if (burst > 0) { const hq = P(haloC); front.push(<Glow key="bu" id={`${ctx.uid}bu`} x={hq.x} y={hq.y} r={36 * burst} color={LIFE} a={0.7 * burst} />); }
    }
    if (aid === 'protective-teleport') {
      (wardFront ? front : back).push(<g key="w">{ward(0.4)}</g>);
      const o0 = v3(0, 14, 0), o1 = v3(78, 14, 0);
      const v1 = clamp((at - 10) / 8) * (1 - clamp((at - 24) / 20));
      front.push(<g key="smoke">
        {at < 22 && Particles(ctx, { origin: o0, count: 50, seed: 4, t: at - 8, spawn: 10, life: 12, speed: 1.1, spread: 1.4, dir: v3(0, 0.6, 0), size: 2.2, color: '#5b5fd0', color2: SPIRIT, drag: 0.1, a: 0.8 })}
        {at >= 17 && Particles(ctx, { origin: o1, count: 60, seed: 9, t: at - 17, spawn: 8, life: 22, speed: 0.9, spread: 1.4, dir: v3(0, 0.5, 0), size: 2.4, color: '#5b5fd0', color2: SPIRIT, drag: 0.08, a: 0.8 })}
      </g>);
      const sa = P(o0), sb = P(o1);
      if (at > 14 && at < 26) front.push(<path key="trail" d={`M${n1(sa.x)} ${n1(sa.y)}L${n1(sb.x)} ${n1(sb.y)}`} stroke={SPIRIT} strokeWidth={2.4} opacity={0.5 * flash(at, 18, 6)} strokeLinecap="round" />);
      front.push(Shock(ctx, { center: v3(0, 0.3, 0), t: at - 15, dur: 14, maxR: 26, color: SPIRIT, width: 0.6 }), Shock(ctx, { center: v3(78, 0.3, 0), t: at - 20, dur: 18, maxR: 40, color: '#ffffff', width: 0.7 }));
      const sh = clamp((at - 22) / 8) * (1 - smooth(60, 74, at));
      if (sh > 0) { const c0 = P(add(WARD, v3(-10, 30, 0))); back.push(<g key="shield" opacity={sh}><ellipse cx={c0.x} cy={c0.y} rx={7} ry={34} fill={SPIRIT} opacity={0.18} stroke={SPIRIT} strokeWidth={0.6} /></g>); }
      void v1;
    }
    if (aid === 'supernatural-luck') {
      const ctr = add(haloC, v3(0, -8, 0));
      const charms = [0, 1, 2, 3].map((k) => {
        const a = k / 4 * TAU + at * 0.07;
        const pos = add(ctr, v3(Math.cos(a) * 16, Math.sin(a * 1.5) * 3, Math.sin(a) * 16));
        const q = P(pos);
        const sh = [
          <g key="clv"><circle cx={-0.9} cy={-0.9} r={1} /><circle cx={0.9} cy={-0.9} r={1} /><circle cx={-0.9} cy={0.9} r={1} /><circle cx={0.9} cy={0.9} r={1} /></g>,
          <path key="star" d="M0 -2.4L0.7 -0.7L2.4 -0.6L1.1 0.5L1.5 2.3L0 1.3L-1.5 2.3L-1.1 0.5L-2.4 -0.6L-0.7 -0.7Z" />,
          <path key="moon" d="M1 -2.2A2.4 2.4 0 1 0 1 2.2A1.8 1.8 0 1 1 1 -2.2Z" />,
          <g key="coin"><circle r={1.9} /><circle r={0.8} fill="#6a4a12" /></g>][k];
        return { d: q.d, el: <g key={k} transform={`translate(${n1(q.x)} ${n1(q.y)})`} fill={GOLD} stroke="#6a4a12" strokeWidth={0.2}><Glow id={`${ctx.uid}cm${k}`} x={0} y={0} r={5} color={GOLD} a={0.55 * g} />{sh}</g> };
      });
      const aura = clamp(at / 14) * (1 - smooth(76, 90, at));
      const cp = P(ctr);
      back.push(<g key="aura"><Glow id={`${ctx.uid}au`} x={cp.x} y={cp.y} r={44} color={GOLD} a={0.22 * aura * g} /></g>);
      charms.filter((c) => c.d < 0).forEach((c) => back.push(c.el));
      charms.filter((c) => c.d >= 0).forEach((c) => front.push(c.el));
      const from = v3(150, 72, 0), shieldP = v3(38, 30, 0), hitP = v3(0, 26, 0);
      const tb = clamp((at - 18) / 22);
      if (at >= 18 && at < 74) {
        const sp = P(from), hp = P(shieldP), cq = P(hitP);
        if (at < 42) front.push(<g key="curse"><Lightning a={sp} b={{ x: lerp(sp.x, hp.x, ease.outQuad(tb)), y: lerp(sp.y, hp.y, ease.outQuad(tb)) }} seed={5} t={at} color="#7a2cff" core="#f0d8ff" width={0.7} jag={6} branches={2} /></g>);
        else {
          const dfl = clamp((at - 42) / 16);
          const away = P(v3(60 + dfl * 40, 90 + dfl * 60, 0));
          front.push(<g key="defl"><Lightning a={hp} b={away} seed={9} t={at} color="#7a2cff" core="#f0d8ff" width={0.6} jag={5} branches={1} alpha={1 - dfl} /></g>);
        }
        const wd = flash(at, 42, 12) + 0.35 * clamp((at - 28) / 10) * (1 - smooth(52, 74, at));
        front.push(<g key="clover" transform={`translate(${n1(hp.x)} ${n1(hp.y)}) scale(${n1(0.9 + 0.3 * ease.outBack(clamp((at - 28) / 10)))})`} opacity={clamp(wd)} fill={GOLD} stroke="#fff2b0" strokeWidth={0.3}>
          <Glow id={`${ctx.uid}cl`} x={0} y={0} r={16} color={GOLD} a={0.7 * g} />
          {[[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} />)}<path d="M0 0L2.6 9" stroke="#fff2b0" strokeWidth={0.9} />
        </g>);
        front.push(<g key="shards">{Particles(ctx, { origin: shieldP, count: 36, seed: 12, t: at - 42, spawn: 4, life: 22, speed: 1.4, spread: 1.4, dir: v3(0.3, 0.6, 0), size: 0.9, color: GOLD, color2: '#a050ff', streak: 1.2, grav: -0.05, a: 1 })}</g>);
        void cq;
      }
    }
  }
  const sock: Socket[] = [];
  const sa = (id: string, kind: Socket['kind'], v: V3) => { const q = P(v); sock.push({ id, kind, x: q.x, y: q.y, depth: q.d }); };
  sa('groundAnchor', 'ground', v3(0, 0, 0)); sa('eyeL', 'effect', HL(6, 2, 3.9)); sa('eyeR', 'effect', HL(6, 2, -3.9)); sa('mouth', 'effect', HL(9, -2, 0));
  sa('chest', 'body', B(v3(10, 0, 0))); sa('lifeRing', 'effect', haloC); sa('tailTip', 'effect', tailTip);
  for (const k of Object.keys(pawPos)) sa(k, k.startsWith('pawF') ? 'weapon-contact' : 'ground', pawPos[k]);
  const seg = (a: V3, b: V3): [number, number, number, number] => { const A = P(a), Bq = P(b); return [A.x, A.y, Bq.x, Bq.y]; };
  const rig = {
    bones: [...spineW.slice(1).map((v, i) => seg(spineW[i], v)), seg(neckBase, headC), ...tp.slice(1).map((v, i) => seg(tp[i], v)), ...bones.map(([a, b]) => seg(a, b))],
    joints: [...spineW, headC, ...joints, tailTip].map((v) => { const q = P(v); return [q.x, q.y] as [number, number]; }),
  };
  void bodyFwd; void DEG; void sub;
  return {
    node: (
      <g opacity={pose.ghost}>
        <g>{back}</g>
        {lifeBack.map((n, i) => <React.Fragment key={'lb' + i}>{n.el}</React.Fragment>)}
        <Layered parts={parts} />
        {lifeFront.map((n, i) => <React.Fragment key={'lf' + i}>{n.el}</React.Fragment>)}
        <g>{front}</g>
      </g>
    ),
    sockets: sock, rig, ground: { rx: 17, ry: 3.6 },
  };
}
const lerp3m = (a: V3, b: V3, t: number): V3 => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) });
export type { DrawCtx };
