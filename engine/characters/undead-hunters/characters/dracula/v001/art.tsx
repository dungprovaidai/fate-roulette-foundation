import React, { type ReactNode } from 'react';
import { clamp, f2, lerp, mix, sstep, type Pt } from '../../../core/math';
import type { DrawCtx, Layer } from '../../../core/types';
import { arm, leg, ring, surf, torso } from '../../../render/body';
import { damageMarks } from '../../../render/damage';
import { drawHead, type FaceStyle } from '../../../render/face';
import { P2, S, capsule, closed, grad, hil, open, poly, shd } from '../../../render/paint';
import { weaponLayer } from '../../../render/weapon';
import { chain, sample } from '../../../motion/secondary';

export const PAL = {
  skin: '#dcd3dd', skinShade: '#8f7fa6', coat: '#1d1527', coatHi: '#3a2c52', lining: '#8d1233', liningDeep: '#4d0a1c', vest: '#561026', trim: '#bdb6cf',
  shirt: '#ece5ef', trousers: '#171120', boots: '#0f0b16', hair: '#0f0c19', eye: '#d8142f', gold: '#c9b37a', ruby: '#e0143c', line: '#07040d',
};

const faceStyle = (c: DrawCtx): FaceStyle => ({
  skin: PAL.skin, skinShade: PAL.skinShade, line: '#3b2a4f',
  eye: { w: 0.4, h: 0.21, tilt: 0.24, iris: PAL.eye, iris2: '#6e0616', sclera: '#f1eaf0', lid: '#150b1d', lash: 1.15, shadow: '#6b3a6a', shadowH: 0.7, pupil: 'slit', irisR: 0.98, glow: '#ff1f45', flick: 0.34, lower: '#5b3a6b' },
  eyeY: -0.02, eyeLon: 0.44, brow: { col: '#100a18', th: 1.7, len: 0.7, dy: 0.04 }, nose: 1.15,
  mouth: { y: -0.56, w: 0.36, lip: '#8e2a48', line: '#3a1026', lipFull: 0.5 },
  hairline: (lon) => 0.55 - 0.1 * Math.min(1, Math.abs(lon)) - (Math.abs(lon) < 0.3 ? 0.18 - Math.abs(lon) * 0.6 : 0),
  hair: PAL.hair, hairShade: '#05030a', hairCut: -0.32, hairG: 1.06, hairGy: 1.05, ear: 1.1, earPoint: 0.55, cheek: '#b84564', lonMax: 1.22,
  marks: (t) => {
    // subtle hollow cheek shading & under-eye shadow for gaunt elegance
    const out: ReactNode[] = [];
    for (const sd of [-1, 1]) {
      const p = t.surf(-0.46, sd * 0.78, 1.0), ca = Math.cos(t.th + sd * 0.78);
      if (ca > 0.15) out.push(<ellipse key={'h' + sd} cx={p.x} cy={p.y} rx={t.R * 0.2 * ca} ry={t.R * 0.34} fill="#6a4a82" opacity="0.22" />);
    }
    return <g>{out}</g>;
  },
});

// ------------------------------------------------------------------ cape ---
function strands(c: DrawCtx, S_ = 6, n = 9) {
  const { rig, pose } = c;
  const Lc = 112;
  const fl = clamp(pose.fx1, 0, 1.4);
  const out: Pt[][] = [];
  for (let k = 0; k <= S_; k++) {
    const kk = k / S_ * 2 - 1;
    const pick = (r: any) => {
      const a = r.j.shoulderL, b = r.j.shoulderR;
      const u = (kk + 1) / 2;
      const nk = r.j.neck;
      return { x: lerp(b.x, a.x, u), y: lerp(b.y, a.y, u) * 0.9 + nk.y * 0.1, p: nk.p, d: nk.d };
    };
    const wingL = k === S_ ? clamp(pose.fx2, 0, 1) : k === S_ - 1 ? clamp(pose.fx2, 0, 1) * 0.5 : 0;
    const wingR = k === 0 ? clamp(pose.fx3, 0, 1) : k === 1 ? clamp(pose.fx3, 0, 1) * 0.5 : 0;
    const wing = wingL + wingR;
    const hand = k >= S_ - 1 ? rig.j.wristL : rig.j.wristR;
    const pts = chain(c, pick as any, {
      n, drag: 1.05 + fl * 0.2, wave: 3.6 + fl * 5, waveF: 0.7 + fl * 0.5, wavePh: 0.62, seed: k * 1.3, waveAxis: { x: 1, y: 0.35 },
      rest: (i, u) => {
        const wide = 1 + u * (0.5 + fl * 1.2);
        const x3 = kk * ((rig.P.shoulderW + 2) * (wide - 1) + 2.5) + kk * fl * u * u * 24;
        const y3 = -Lc * u * (0.86 + 0.14 * Math.abs(kk)) * (1 - fl * 0.12 * u);
        const z3 = -(6 + u * 20) + fl * u * u * 14;
        const v = rig.fr.chest([x3, y3 + 4, z3]);
        const pr = rig.proj(v);
        const o = rig.proj([0, 0, 0]);
        return P2(pr.x - o.x, pr.y - o.y);
      },
    });
    if (wing > 0.01) {
      const w = clamp(wing, 0, 1);
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const tx = lerp(pts[i].x, hand.x + (k >= S_ - 1 ? 4 : -4), w * sstep(u * 1.1) * 0.95);
        const ty = lerp(pts[i].y, hand.y + 6 + (1 - u) * -8, w * sstep(u * 1.1) * 0.95);
        pts[i] = P2(tx, ty);
      }
    }
    out.push(pts);
  }
  return out;
}

function capeLayers(c: DrawCtx): Layer[] {
  const { rig, pose } = c;
  const st = strands(c);
  const S_ = st.length - 1, n = st[0].length - 1;
  const cosY = Math.cos(c.yaw + rig.yawChest);
  const front = sstep((cosY + 0.35) / 0.9); // 1 = seen from front (lining visible)
  const outer = PAL.coat, lining = PAL.lining;
  const face = mix(outer, lining, front);
  const trim = mix(lining, outer, front);
  const left = st.map((s) => s[0]);
  void left;
  const edgeL = st[S_], edgeR = st[0];
  const hem: Pt[] = st.map((s, k) => {
    const p = s[n];
    const up = Math.sin((k / S_) * Math.PI * S_) * 0 + (k % 2 ? -3.5 : 0);
    return P2(p.x, p.y + up);
  });
  const outline = [...edgeR.slice(0, n), ...hem, ...[...edgeL.slice(0, n)].reverse()];
  const d = closed(outline, 0.85);
  const nodes: ReactNode[] = [];
  nodes.push(<g key="base">{S(c, d, face, { line: '#07040d', lw: 1.1, k: 7, rk: 1.4, hatch: true })}</g>);
  // pleats
  for (let k = 0; k < S_; k++) {
    const a = st[k], b = st[k + 1];
    const q = [...a.slice(1), ...[...b.slice(1)].reverse()];
    nodes.push(<path key={'p' + k} d={closed(q, 0.5)} fill={k % 2 ? '#000' : hil(face, 0.4)} opacity={k % 2 ? 0.2 : 0.06} />);
  }
  // hem trim band
  const band: Pt[] = [...st.map((s) => s[n - 1]), ...[...hem].reverse()];
  nodes.push(<path key="hem" d={closed(band, 0.6)} fill={trim} opacity="0.9" stroke="#07040d" strokeWidth="0.5" />);
  nodes.push(<path key="edgeA" d={open(edgeL, 1)} fill="none" stroke={trim} strokeWidth="1.3" opacity="0.8" />);
  nodes.push(<path key="edgeB" d={open(edgeR, 1)} fill="none" stroke={trim} strokeWidth="1.3" opacity="0.8" />);
  const z = -cosY * 15 - 2 + (pose.fx4 > 0.5 ? 30 : 0);
  return [{ z, key: 'cape', node: <g>{nodes}</g> }];
}

function collar(c: DrawCtx): Layer {
  const { rig } = c;
  const nk = rig.j.neck.p;
  const cf = rig.fr.chest;
  const pts = [
    rig.proj([nk[0] + cf([13, 0, 0])[0], nk[1] + cf([13, 0, 0])[1], nk[2] + cf([13, 0, 0])[2]]),
    rig.proj(add3(nk, cf([21, 22, -8]))), rig.proj(add3(nk, cf([10, 17, -11]))), rig.proj(add3(nk, cf([0, 9, -9]))), rig.proj(add3(nk, cf([-10, 17, -11]))),
    rig.proj(add3(nk, cf([-21, 22, -8]))), rig.proj(add3(nk, cf([-13, 0, 0]))),
  ];
  const cosY = Math.cos(c.yaw + rig.yawChest);
  const inside = mix(PAL.coat, PAL.lining, sstep((cosY + 0.3) / 0.9));
  const d = closed(pts.map((p) => P2(p.x, p.y)), 0.55);
  return { z: -cosY * 8 + 3, key: 'collar', node: <g>{S(c, d, inside, { line: '#07040d', lw: 1, k: 3 })}<path d={open(pts.slice(1, 6).map((p) => P2(p.x, p.y)), 0.8)} stroke={PAL.trim} strokeWidth="0.9" fill="none" opacity="0.7" /></g> };
}
const add3 = (a: number[], b: number[]) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as [number, number, number];

// ------------------------------------------------------------------ body ---
function coat(c: DrawCtx): Layer {
  const { rig } = c;
  const lag = (u: number) => { const a = sample(c.hist, clamp(u, 0, 1), (r) => r.j.pelvis), b = rig.j.pelvis; return P2(a.x - b.x, 0); };
  const tw = rig.pose.fx1 * 4;
  const body = torso(rig, { t0: -0.95, t1: 1.02, n: 18, ga: 1.12, gb: 1.14, wf: (t) => (t < 0 ? -t * (8 + tw) : 0), shift: (t) => (t < 0 ? P2(lag(-t * 1.8).x * 0.9 * (-t / 0.95), 0) : P2(0, 0)) });
  const nodes: ReactNode[] = [];
  nodes.push(<g key="coat">{S(c, body.d, PAL.coat, { line: '#07040d', lw: 1.2, k: 5, rk: 1.6, hatch: true })}</g>);
  const th = rig.yaw + rig.yawChest;
  const facing = Math.cos(th);
  if (facing > 0.05) {
    // vest
    const L: Pt[] = [], R: Pt[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = lerp(0.03, 0.9, i / 8);
      const w = 0.34 - 0.18 * sstep((t - 0.5) / 0.5);
      const a = surf(rig, t, w, 1.1), b = surf(rig, t, -w, 1.1);
      L.push(P2(a.x, a.y)); R.push(P2(b.x, b.y));
    }
    const vest = closed([...L, ...[...R].reverse()], 0.8);
    nodes.push(<g key="vest">{S(c, vest, PAL.vest, { line: '#2a0610', lw: 0.8, k: 2.4, hatch: true })}</g>);
    // brocade diamonds
    for (let i = 0; i < 5; i++) for (let s = -1; s <= 1; s += 2) {
      const p = surf(rig, 0.12 + i * 0.15, s * 0.16, 1.12);
      if (p.vis) nodes.push(<path key={`b${i}${s}`} d={`M${f2(p.x)} ${f2(p.y - 1.8)}l1.3 1.8l-1.3 1.8l-1.3 -1.8z`} fill={PAL.gold} opacity="0.55" />);
    }
    // silver trim on vest edges
    nodes.push(<path key="vt1" d={open(L, 1)} stroke={PAL.trim} strokeWidth="0.8" fill="none" opacity="0.8" />, <path key="vt2" d={open(R, 1)} stroke={PAL.trim} strokeWidth="0.8" fill="none" opacity="0.8" />);
    // buttons
    for (let i = 0; i < 5; i++) { const p = surf(rig, 0.1 + i * 0.13, 0, 1.12); if (p.vis) nodes.push(<circle key={'bt' + i} cx={p.x} cy={p.y} r="0.95" fill={PAL.trim} stroke="#07040d" strokeWidth="0.3" />); }
    // shirt V + jabot
    const sv = [surf(rig, 0.98, 0.3, 1.1), surf(rig, 0.9, 0.12, 1.12), surf(rig, 0.66, 0, 1.12), surf(rig, 0.9, -0.12, 1.12), surf(rig, 0.98, -0.3, 1.1)].map((p) => P2(p.x, p.y));
    nodes.push(<g key="shirt">{S(c, closed(sv, 0.6), PAL.shirt, { line: '#6a5b7a', lw: 0.6, k: 1.5 })}</g>);
    for (let i = 0; i < 5; i++) {
      const t = 0.94 - i * 0.07;
      const p = surf(rig, t, 0, 1.18);
      const rx = (6.4 - i * 0.7) * Math.max(0.3, Math.abs(facing));
      nodes.push(<g key={'j' + i}>{S(c, `M${f2(p.x - rx)} ${f2(p.y)}Q${f2(p.x)} ${f2(p.y + 5.4)} ${f2(p.x + rx)} ${f2(p.y)}Q${f2(p.x)} ${f2(p.y - 3.4)} ${f2(p.x - rx)} ${f2(p.y)}Z`, mix(PAL.shirt, '#d7cde0', i * 0.12), { line: '#7b6a8d', lw: 0.5, k: 1.2 })}</g>);
    }
    const br = surf(rig, 0.78, 0, 1.2);
    nodes.push(<g key="brooch"><circle cx={br.x} cy={br.y} r="2.3" fill={PAL.trim} stroke="#07040d" strokeWidth="0.4" /><circle cx={br.x} cy={br.y} r="1.35" fill={PAL.ruby} /><circle cx={br.x - 0.4} cy={br.y - 0.5} r="0.4" fill="#fff" opacity="0.9" /></g>);
    // coat front edges, lapels & hem line
    const lapL: Pt[] = [], lapR: Pt[] = [];
    for (let i = 0; i <= 7; i++) { const t = lerp(0.98, -0.5, i / 7); const w = 0.62 - 0.32 * (i / 7) ; if (t > 0.3) { const a = surf(rig, t, w, 1.13), b = surf(rig, t, -w, 1.13); lapL.push(P2(a.x, a.y)); lapR.push(P2(b.x, b.y)); } else { const w2 = 0.3 + (0.3 - t) * 0.5; const a = surf(rig, t, w2, 1.18), b = surf(rig, t, -w2, 1.18); lapL.push(P2(a.x, a.y)); lapR.push(P2(b.x, b.y)); } }
    nodes.push(<path key="la" d={open(lapL, 1)} stroke={PAL.lining} strokeWidth="1.7" fill="none" strokeLinecap="round" />, <path key="lb" d={open(lapR, 1)} stroke={PAL.lining} strokeWidth="1.7" fill="none" strokeLinecap="round" />);
    // open gap below waist
    const gap: Pt[] = [];
    for (let i = 0; i <= 5; i++) { const t = lerp(0.02, -0.95, i / 5); const w = 0.18 + (0.02 - t) * 0.5; const a = surf(rig, t, w, 1.2); gap.push(P2(a.x, a.y)); }
    for (let i = 5; i >= 0; i--) { const t = lerp(0.02, -0.95, i / 5); const w = 0.18 + (0.02 - t) * 0.5; const a = surf(rig, t, -w, 1.2); gap.push(P2(a.x, a.y)); }
    nodes.push(<path key="gap" d={poly(gap)} fill={PAL.trousers} opacity={clamp(facing * 1.4, 0, 1)} />);
    // watch chain
    const w0 = surf(rig, 0.4, 0, 1.14), w1 = surf(rig, 0.3, 0.42, 1.14);
    nodes.push(<path key="chain" d={`M${f2(w0.x)} ${f2(w0.y)}Q${f2((w0.x + w1.x) / 2)} ${f2(Math.max(w0.y, w1.y) + 3)} ${f2(w1.x)} ${f2(w1.y)}`} stroke={PAL.gold} strokeWidth="0.6" fill="none" />);
  } else {
    // back: centre seam + vent
    const s = ring(rig, 0, { side: 'back', n: 2 });
    void s;
    const seam: Pt[] = [];
    for (let i = 0; i <= 8; i++) { const t = lerp(0.92, -0.55, i / 8); const p = surf(rig, t, Math.PI, 1.13); seam.push(P2(p.x, p.y)); }
    nodes.push(<path key="seam" d={open(seam, 1)} stroke="#07040d" strokeWidth="0.8" fill="none" opacity="0.7" />);
  }
  nodes.push(<g key="dm">{damageMarks(c)}</g>);
  return { z: 2.6, key: 'coat', node: <g>{nodes}</g> };
}

function neckNode(c: DrawCtx): Layer {
  const { rig } = c;
  const a = rig.j.neck, b = rig.j.head;
  const d = capsule(P2(a.x, a.y - 2), P2(b.x, b.y + 5), 3.8, 3.5, 0);
  return { z: 4, key: 'neck', node: <g>{S(c, d, PAL.skin, { line: '#3b2a4f', lw: 0.8, k: 2, shade: PAL.skinShade })}</g> };
}

function backHair(c: DrawCtx): Layer {
  const { rig } = c;
  const R = rig.P.headR;
  const cosY = Math.cos(c.yaw + rig.yawHead);
  const mk = (sd: number) => {
    const pick = (r: any) => { const h = r.j.head; const back = r.proj([0, 0, 0]); void back; return { x: h.x + sd * R * 0.55, y: h.y + R * 0.2, p: h.p, d: h.d } as any; };
    return chain(c, pick, { n: 6, drag: 1.1, wave: 1.6, waveF: 0.8, seed: sd, rest: (i, u) => P2(sd * (R * 0.6 + u * 3) * Math.abs(Math.cos(c.yaw)) * 0.9 - Math.sin(c.yaw) * u * 4, u * 26 + R * 0.1) });
  };
  const a = mk(-1), b = mk(1);
  const pts = [...a, ...[...b].reverse()];
  const d = closed(pts, 0.8);
  return { z: -cosY * 6 - 1, key: 'bhair', node: <g>{S(c, d, PAL.hair, { line: '#05030a', lw: 0.9, k: 3, shade: '#05030a', hatch: true })}</g> };
}

function head(c: DrawCtx): Layer {
  const fs = faceStyle(c);
  const node = drawHead(c, fs, {
    front: (t) => {
      const out: ReactNode[] = [];
      // slicked-back sheen strokes + temple locks
      for (let i = 0; i < 5; i++) {
        const y = 0.45 + i * 0.1;
        const pts: Pt[] = [];
        for (let k = 0; k <= 6; k++) { const lon = lerp(-0.9, 0.9, k / 6); const p = t.surf(y + Math.cos(lon) * 0.04, lon, 1.08, 1.06); if (p.vis) pts.push(P2(p.x, p.y)); }
        if (pts.length > 2) out.push(<path key={'sh' + i} d={open(pts, 1)} stroke="#4b4476" strokeWidth="0.55" fill="none" opacity={0.5 - i * 0.05} />);
      }
      for (const sd of [-1, 1]) {
        const a = t.surf(0.42, sd * 1.05, 1.07), b = t.surf(-0.2, sd * 1.12, 1.05), m = t.surf(0.1, sd * 1.12, 1.1);
        if (a.vis || b.vis) out.push(<path key={'lk' + sd} d={`M${f2(a.x)} ${f2(a.y)}Q${f2(m.x)} ${f2(m.y)} ${f2(b.x)} ${f2(b.y)}`} stroke={PAL.hair} strokeWidth="2.4" fill="none" strokeLinecap="round" />);
      }
      return <g>{out}</g>;
    },
  });
  return { z: c.rig.j.head.d + 9, key: 'head', node };
}

// --------------------------------------------------------------- weapons ---
function cane(c: DrawCtx): ReactNode {
  const wood = '#17101f';
  return (
    <g>
      {S(c, capsule(P2(-4, 0), P2(94, 0), 1.45, 1.1, 0), wood, { line: '#05030a', lw: 0.6, k: 0.8, rk: 0.5 })}
      {[18, 52, 86].map((x) => <rect key={x} x={x} y="-1.7" width="2.6" height="3.4" rx="0.6" fill={PAL.trim} stroke="#05030a" strokeWidth="0.3" />)}
      <path d="M92 -1.3L98 -0.7L98 0.7L92 1.3Z" fill={PAL.trim} stroke="#05030a" strokeWidth="0.3" />
      {/* bat-wing pommel */}
      <g transform="translate(-9 0)">
        {S(c, closed([P2(3, 0), P2(-1, -2.4), P2(-5, -6.4), P2(-8, -2.2), P2(-10, -4.6), P2(-11, 0), P2(-10, 4.6), P2(-8, 2.2), P2(-5, 6.4), P2(-1, 2.4)], 0.5), PAL.trim, { line: '#05030a', lw: 0.6, k: 1, rk: 0.6 })}
        <circle cx="-5" cy="0" r="1.7" fill={PAL.ruby} stroke="#05030a" strokeWidth="0.3" />
        <circle cx="-5.5" cy="-0.5" r="0.5" fill="#fff" opacity="0.8" />
      </g>
    </g>
  );
}
function scabbard(c: DrawCtx): ReactNode {
  return (
    <g>
      {S(c, capsule(P2(2, 0), P2(78, 0), 1.7, 1.3, 0), '#1a0d1f', { line: '#05030a', lw: 0.6, k: 0.8 })}
      <rect x="1" y="-2.1" width="3" height="4.2" rx="0.8" fill={PAL.trim} /><rect x="74" y="-1.8" width="4" height="3.6" rx="0.8" fill={PAL.trim} />
      <path d="M1 0C-1 -5 3 -6 5 -4.5M1 0C-1 5 3 6 5 4.5" stroke={PAL.trim} strokeWidth="1" fill="none" />
      {S(c, capsule(P2(-9, 0), P2(0, 0), 1.2, 1.2, 0), '#3d0b1b', { line: '#05030a', lw: 0.5, k: 0.5 })}
      <circle cx="-10.5" cy="0" r="1.9" fill={PAL.trim} stroke="#05030a" strokeWidth="0.4" /><circle cx="-10.5" cy="0" r="0.9" fill={PAL.ruby} />
    </g>
  );
}
function rapier(c: DrawCtx): ReactNode {
  const g = 0.5 + 0.5 * Math.sin(c.t * 5);
  return (
    <g>
      <path d="M2 -1.1L96 -0.55L102 0L96 0.55L2 1.1Z" fill="#c9283f" opacity="0.28" filter={`url(#${c.uid}-b1)`} transform="scale(1 2.6)" />
      <path d="M2 -1.5L94 -0.7L104 0L94 0.7L2 1.5Z" fill="#e8dfe8" stroke="#3a0a1a" strokeWidth="0.35" />
      <path d="M3 0L99 0" stroke="#b01a38" strokeWidth="0.55" opacity={0.6 + g * 0.3} />
      <path d="M3 -1.5L94 -0.7L104 0" stroke="#ff7a8f" strokeWidth="0.3" fill="none" opacity="0.8" />
      {/* swept hilt guard */}
      <path d="M1 0C-1 -7 5 -9 8 -6.5M1 0C-1 7 5 9 8 6.5M-1 -2L-1 2" stroke={PAL.trim} strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <ellipse cx="1.5" cy="0" rx="3.4" ry="5.6" fill="#2a1630" stroke={PAL.trim} strokeWidth="0.8" />
      <circle cx="1.5" cy="0" r="1.6" fill={PAL.ruby} />
      {S(c, capsule(P2(-11, 0), P2(-1, 0), 1.35, 1.35, 0), '#3d0b1b', { line: '#05030a', lw: 0.5, k: 0.5 })}
      <circle cx="-12.5" cy="0" r="2.2" fill={PAL.trim} stroke="#05030a" strokeWidth="0.4" />
      <circle cx="-12.5" cy="0" r="1" fill={PAL.ruby} />
    </g>
  );
}

export function drawDracula(c: DrawCtx): Layer[] {
  const { def } = c;
  const layers: Layer[] = [];
  const legSt = { skin: PAL.skin, thigh: PAL.trousers, shin: PAL.trousers, boot: PAL.boots, bootH: 0.42, r: 1, cap: '#17101f', sole: '#05030a', footR: 4.6, line: '#06030b' };
  layers.push(leg(c, 'L', legSt), leg(c, 'R', legSt));
  layers.push(...capeLayers(c), collar(c), backHair(c), neckNode(c), coat(c));
  const armSt = { skin: PAL.skin, sleeve: PAL.coat, cuff: '#efe8f1', sleeveTo: 0.86, r: 1.0, nails: 2.7, nailCol: '#241033', line: '#07040d', handLine: '#3b2a4f' };
  layers.push(arm(c, 'L', armSt), arm(c, 'R', armSt));
  layers.push(weaponLayer(c, def.weapons.primary, 'primary', (cc) => cane(cc)));
  if (def.weapons.secondary) layers.push(weaponLayer(c, def.weapons.secondary, 'secondary', (cc, inHand) => (inHand ? rapier(cc) : scabbard(cc))));
  layers.push(head(c));
  void grad; void shd;
  return layers;
}
