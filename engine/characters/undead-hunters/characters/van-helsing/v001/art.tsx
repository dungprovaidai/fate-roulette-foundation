import React, { type ReactNode } from 'react';
import { add, clamp, f2, lerp, mix, sstep, type Pt } from '../../../core/math';
import type { DrawCtx, Layer } from '../../../core/types';
import { arm, leg, surf, torso } from '../../../render/body';
import { damageMarks } from '../../../render/damage';
import { drawHead, lathe, type FaceStyle, type HeadTools } from '../../../render/face';
import { P2, S, capsule, closed, hil, inView, open, poly, shd } from '../../../render/paint';
import { weaponLayer } from '../../../render/weapon';
import { sample } from '../../../motion/secondary';

export const PAL = {
  skin: '#c8987a', skinShade: '#7a4a44', coat: '#2f343b', coatHi: '#4b535d', lining: '#6d1c1f', leather: '#4a3223', leatherHi: '#7b5636',
  brass: '#c9a04c', silver: '#d3dae4', holy: '#8fe6ff', hat: '#1d1b20', shirt: '#cfc4ad', trousers: '#2b2824', boots: '#2a1c14', hair: '#2b221d', grey: '#8b8a8c', wood: '#5b3a25',
};

const faceStyle = (): FaceStyle => ({
  skin: PAL.skin, skinShade: PAL.skinShade, line: '#4a2a2a',
  eye: { w: 0.36, h: 0.2, tilt: 0.04, iris: '#5f8fb0', iris2: '#2c4a63', sclera: '#e9e2d6', lid: '#2a1612', lash: 1.15, shadow: '#5a3a38', shadowH: 0.5, pupil: 'round', irisR: 0.95, flick: 0.05 },
  eyeY: -0.02, eyeLon: 0.45, brow: { col: '#2b221d', th: 2.2, len: 0.72, dy: 0.02 }, nose: 1.3,
  mouth: { y: -0.58, w: 0.34, lip: '#9a5a4e', line: '#4a2020', lipFull: 0.2 },
  hairline: (lon) => 0.5 - 0.06 * Math.abs(lon), hair: PAL.hair, hairShade: '#120d0b', hairCut: -0.2, hairG: 1.06, hairGy: 1.04, ear: 1.0, earPoint: 0, cheek: '#a2604f', lonMax: 1.3,
  marks: (t) => {
    // weathered cheek lines + stubble
    const out: ReactNode[] = [];
    for (const sd of [-1, 1]) {
      const p = t.surf(-0.62, sd * 0.5, 1.0), ca = Math.cos(t.th + sd * 0.5);
      if (ca > 0.1) out.push(<ellipse key={'st' + sd} cx={p.x} cy={p.y} rx={t.R * 0.42 * ca} ry={t.R * 0.3} fill={`url(#${t.c.uid}-hatch)`} opacity="0.55" />);
      const q = t.surf(-0.2, sd * 0.75, 1.0), cb = Math.cos(t.th + sd * 0.75);
      if (cb > 0.15) out.push(<path key={'wr' + sd} d={`M${f2(q.x - 2)} ${f2(q.y)}q2 2.4 4 0`} stroke="#6a3a36" strokeWidth="0.4" fill="none" opacity="0.6" />);
    }
    return <g>{out}</g>;
  },
});

function hat(t: HeadTools): ReactNode {
  const R = t.R;
  const y0 = R * 0.86;
  const brim = lathe(t, [{ y: y0 - 1.6, rx: R * 2.05, rz: R * 2.05 }, { y: y0 - 0.2, rx: R * 1.9, rz: R * 1.9 }, { y: y0 + 1.1, rx: R * 1.15, rz: R * 1.15 }], PAL.hat, { n: 20, cap: '#26232a' });
  const crown = lathe(t, [{ y: y0 + 0.4, rx: R * 1.16, rz: R * 1.2 }, { y: y0 + R * 0.5, rx: R * 1.08, rz: R * 1.12 }, { y: y0 + R * 1.0, rx: R * 0.96, rz: R * 1.0 }, { y: y0 + R * 1.05, rx: R * 0.86, rz: R * 0.9 }], '#232027', { n: 16, cap: '#2b2830' });
  const band = lathe(t, [{ y: y0 + 0.9, rx: R * 1.19, rz: R * 1.23 }, { y: y0 + R * 0.34, rx: R * 1.13, rz: R * 1.17 }], PAL.leather, { n: 16, cap: PAL.leather });
  // silver cross buckle on the front of the band
  const bp = t.c.rig.proj(add(t.c.rig.j.head.p, t.c.rig.fr.head([0, y0 + R * 0.18, R * 1.22])));
  const facing = Math.cos(t.th);
  return (
    <g>{brim}{crown}{band}
      {facing > 0.1 && <g transform={`translate(${f2(bp.x)} ${f2(bp.y)}) scale(${f2(facing)} 1)`}><rect x="-2.2" y="-1.9" width="4.4" height="3.8" rx="0.5" fill={PAL.silver} stroke="#201510" strokeWidth="0.4" /><path d="M0 -1.5V1.5M-1.4 -0.2H1.4" stroke="#201510" strokeWidth="0.55" /></g>}
    </g>
  );
}

function head(c: DrawCtx): Layer {
  const node = drawHead(c, faceStyle(), {
    front: (t) => {
      const out: ReactNode[] = [];
      for (const sd of [-1, 1]) {
        const a = t.surf(0.2, sd * 1.12, 1.07), b = t.surf(-0.55, sd * 0.95, 1.04), m = t.surf(-0.2, sd * 1.05, 1.1);
        if (a.vis || b.vis) out.push(<path key={'sb' + sd} d={`M${f2(a.x)} ${f2(a.y)}Q${f2(m.x)} ${f2(m.y)} ${f2(b.x)} ${f2(b.y)}`} stroke={PAL.hair} strokeWidth="3.4" fill="none" strokeLinecap="round" />);
      }
      // scar across the left brow
      const s0 = t.surf(0.5, 0.2, 1.0), s1 = t.surf(-0.12, 0.7, 1.0);
      if (s0.vis && s1.vis) out.push(<g key="scar"><path d={`M${f2(s0.x)} ${f2(s0.y)}L${f2(s1.x)} ${f2(s1.y)}`} stroke="#b5675a" strokeWidth="0.9" strokeLinecap="round" /><path d={`M${f2(s0.x)} ${f2(s0.y)}L${f2(s1.x)} ${f2(s1.y)}`} stroke="#e7b0a0" strokeWidth="0.3" /></g>);
      // brass monocle on the left eye
      const e = t.surf(-0.02, 0.45, 1.03), ca = Math.cos(t.th + 0.45);
      if (ca > 0.2) out.push(<g key="mono"><ellipse cx={e.x} cy={e.y} rx={t.R * 0.34 * ca} ry={t.R * 0.34} fill={PAL.holy} opacity="0.16" stroke={PAL.brass} strokeWidth="1.1" /><path d={`M${f2(e.x - t.R * 0.2 * ca)} ${f2(e.y - t.R * 0.2)}q${f2(t.R * 0.12)} ${f2(-t.R * 0.1)} ${f2(t.R * 0.24)} ${f2(-t.R * 0.04)}`} stroke="#fff" strokeWidth="0.4" fill="none" opacity="0.8" /><path d={`M${f2(e.x + t.R * 0.3 * ca)} ${f2(e.y + t.R * 0.2)}q${f2(t.R * 0.2)} ${f2(t.R * 0.9)} ${f2(-t.R * 0.1)} ${f2(t.R * 1.6)}`} stroke={PAL.brass} strokeWidth="0.35" fill="none" /></g>);
      return <g>{out}</g>;
    },
    wear: hat,
  });
  return { z: c.rig.j.head.d + 9, key: 'head', node };
}

function backHair(c: DrawCtx): Layer {
  const { rig } = c;
  const h = rig.j.head, R = rig.P.headR;
  const lag = sample(c.hist, 0.7, (r) => r.j.head);
  const sx = lag.x - h.x;
  const w = R * 0.95 * Math.max(0.55, Math.abs(Math.cos(c.yaw)));
  const cy = Math.cos(c.yaw + rig.yawHead);
  const d = closed([P2(h.x - w, h.y - R * 0.2), P2(h.x - w - 1 + sx * 0.4, h.y + R * 0.9), P2(h.x - w * 0.5 + sx * 0.8, h.y + R * 1.7), P2(h.x + w * 0.5 + sx * 0.8, h.y + R * 1.7), P2(h.x + w + 1 + sx * 0.4, h.y + R * 0.9), P2(h.x + w, h.y - R * 0.2)], 0.8);
  return { z: -cy * 6 - 1, key: 'bhair', node: S(c, d, PAL.hair, { line: '#0c0807', lw: 0.8, k: 3, shade: '#0c0807', hatch: true }) };
}

function duster(c: DrawCtx): Layer {
  const { rig } = c;
  const lag = (u: number) => { const a = sample(c.hist, clamp(u, 0, 1), (r) => r.j.pelvis), b = rig.j.pelvis; return a.x - b.x; };
  const sway = Math.sin(c.t * 1.6) * 1.2;
  const body = torso(rig, { t0: -1.12, t1: 1.03, n: 20, ga: 1.16, gb: 1.2, wf: (t) => (t < 0 ? -t * 9 : 0), shift: (t) => (t < 0 ? P2(lag(-t * 1.5) * 0.9 * (-t / 1.1) + sway * (-t / 1.1), 0) : P2(0, 0)) });
  const nodes: ReactNode[] = [];
  nodes.push(S(c, body.d, PAL.coat, { line: '#0c0e12', lw: 1.2, k: 5, rk: 1.6, hatch: true }));
  const facing = Math.cos(rig.yaw + rig.yawChest);
  if (facing > 0.05) {
    // open front: shirt + waistcoat
    const L: Pt[] = [], Rr: Pt[] = [];
    for (let i = 0; i <= 9; i++) { const t = lerp(0.95, -1.1, i / 9); const w = 0.22 + (t < 0.4 ? (0.4 - t) * 0.1 : 0); const a = surf(rig, t, w, 1.19), b = surf(rig, t, -w, 1.19); L.push(P2(a.x, a.y)); Rr.push(P2(b.x, b.y)); }
    const gapUp = closed([...L.slice(0, 6), ...[...Rr.slice(0, 6)].reverse()], 0.6);
    nodes.push(S(c, gapUp, '#4a3a33', { line: '#150d0a', lw: 0.7, k: 2 }));
    const sh = [surf(rig, 0.98, 0.18, 1.2), surf(rig, 0.8, 0.07, 1.2), surf(rig, 0.55, 0, 1.2), surf(rig, 0.8, -0.07, 1.2), surf(rig, 0.98, -0.18, 1.2)].map((p) => P2(p.x, p.y));
    nodes.push(S(c, closed(sh, 0.6), PAL.shirt, { line: '#6a5b48', lw: 0.6, k: 1.4 }));
    // coat edges + lining
    nodes.push(<path key="e1" d={open(L, 1)} stroke={PAL.lining} strokeWidth="2" fill="none" />, <path key="e2" d={open(Rr, 1)} stroke={PAL.lining} strokeWidth="2" fill="none" />);
    // buckles on the coat edges
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const p = surf(rig, 0.8 - i * 0.18, s * 0.3, 1.21); if (p.vis) nodes.push(<rect key={`bk${i}${s}`} x={p.x - 0.9} y={p.y - 1.5} width="1.8" height="3" rx="0.4" fill={PAL.brass} stroke="#150d0a" strokeWidth="0.3" />); }
    // bandolier with consecrated vials
    const bp: Pt[] = [];
    const vials: { p: Pt }[] = [];
    for (let i = 0; i <= 8; i++) { const u = i / 8; const p = surf(rig, lerp(0.93, 0.12, u), lerp(-0.95, 0.85, u), 1.22); bp.push(P2(p.x, p.y)); if (i % 2 === 1 && p.vis) vials.push({ p: P2(p.x, p.y) }); }
    nodes.push(<path key="band" d={open(bp, 1)} stroke="#0f0a08" strokeWidth="5.4" fill="none" strokeLinecap="round" />, <path key="band2" d={open(bp, 1)} stroke={PAL.leather} strokeWidth="4.2" fill="none" strokeLinecap="round" />, <path key="band3" d={open(bp, 1)} stroke={PAL.leatherHi} strokeWidth="0.7" fill="none" strokeDasharray="1.6 1.2" />);
    vials.forEach((v, i) => nodes.push(<g key={'v' + i}>{inView(c, v.p.x, v.p.y) && <circle cx={v.p.x} cy={v.p.y + 0.4} r="3" fill={PAL.holy} opacity="0.35" filter={`url(#${c.uid}-b1)`} />}<rect x={v.p.x - 1.5} y={v.p.y - 2.8} width="3" height="5.8" rx="1.2" fill="#bfeeff" stroke="#201510" strokeWidth="0.5" /><rect x={v.p.x - 1.1} y={v.p.y - 0.2} width="2.2" height="2.6" rx="0.8" fill={PAL.holy} /><rect x={v.p.x - 1.2} y={v.p.y - 3.6} width="2.4" height="1.2" fill={PAL.brass} stroke="#201510" strokeWidth="0.3" /></g>));
    // belt + buckle
    const belt: Pt[] = []; for (let i = 0; i <= 8; i++) { const p = surf(rig, 0.08, lerp(-1.3, 1.3, i / 8), 1.22); if (p.vis) belt.push(P2(p.x, p.y)); }
    if (belt.length > 2) nodes.push(<path key="belt" d={open(belt, 1)} stroke="#150d0a" strokeWidth="5" fill="none" strokeLinecap="round" />, <path key="belt2" d={open(belt, 1)} stroke={PAL.leather} strokeWidth="3.6" fill="none" strokeLinecap="round" />);
    const bu = surf(rig, 0.08, 0, 1.24);
    nodes.push(<rect key="bu" x={bu.x - 2.6} y={bu.y - 2.4} width="5.2" height="4.8" rx="0.8" fill={PAL.brass} stroke="#150d0a" strokeWidth="0.5" />, <circle key="bu2" cx={bu.x} cy={bu.y} r="1.2" fill="#150d0a" />);
  } else {
    const seam: Pt[] = []; for (let i = 0; i <= 10; i++) { const p = surf(rig, lerp(0.95, -1.1, i / 10), Math.PI, 1.19); seam.push(P2(p.x, p.y)); }
    nodes.push(<path key="seam" d={open(seam, 1)} stroke="#0c0e12" strokeWidth="0.9" fill="none" opacity="0.8" />);
    // harness straps on the back
    const s1: Pt[] = [], s2: Pt[] = []; for (let i = 0; i <= 6; i++) { const u = i / 6; const a = surf(rig, lerp(0.95, 0.15, u), Math.PI + lerp(0.7, -0.5, u), 1.2), b = surf(rig, lerp(0.95, 0.15, u), Math.PI - lerp(0.7, -0.5, u), 1.2); s1.push(P2(a.x, a.y)); s2.push(P2(b.x, b.y)); }
    nodes.push(<path key="h1" d={open(s1, 1)} stroke={PAL.leather} strokeWidth="3" fill="none" />, <path key="h2" d={open(s2, 1)} stroke={PAL.leather} strokeWidth="3" fill="none" />);
  }
  nodes.push(<g key="dm">{damageMarks(c, '#8a1020')}</g>);
  return { z: 2.6, key: 'duster', node: <g>{nodes}</g> };
}

function collarNode(c: DrawCtx): Layer {
  const { rig } = c;
  const nk = rig.j.neck.p, cf = rig.fr.chest;
  const mk = (v: [number, number, number]) => rig.proj(add(nk, cf(v)));
  const pts = [mk([15, -3, 3]), mk([17, 14, -3]), mk([8, 11, -8]), mk([0, 7, -10]), mk([-8, 11, -8]), mk([-17, 14, -3]), mk([-15, -3, 3]), mk([-7, 2, 8]), mk([7, 2, 8])];
  const d = closed(pts.map((p) => P2(p.x, p.y)), 0.5);
  return { z: 5.5, key: 'collar', node: S(c, d, PAL.coatHi, { line: '#0c0e12', lw: 1, k: 3 }) };
}

function crossbow(c: DrawCtx): ReactNode {
  const pulse = 0.6 + 0.4 * Math.sin(c.t * 6);
  const gear = (x: number, y: number, r: number, k: number) => <g key={k} transform={`translate(${x} ${y}) rotate(${(c.t * 120 * (k % 2 ? 1 : -1)) % 360})`}><circle r={r} fill="#8c6a2c" stroke="#1d130a" strokeWidth="0.4" /><circle r={r * 0.78} fill="none" stroke="#1d130a" strokeWidth={r * 0.45} strokeDasharray={`${r * 0.5} ${r * 0.42}`} /><circle r={r * 0.28} fill="#1d130a" /></g>;
  return (
    <g>
      <path d="M-26 -1.5L2 -3.2L2 2L-8 2.6L-15 7.6L-26 5.5Z" fill={PAL.wood} stroke="#1d130a" strokeWidth="0.7" />
      <path d="M-24 -0.5L-6 -1.4" stroke="#8c6140" strokeWidth="0.6" />
      {S(c, 'M-3 -4L46 -4L48 -1L46 2L-3 2.4Z', '#58606c', { line: '#14181e', lw: 0.7, k: 1.3 })}
      <path d="M2 -4L2 -7M12 -4V-6M22 -4V-6M32 -4V-6" stroke="#14181e" strokeWidth="0.6" />
      {/* prod (bow limbs) + string */}
      <path d="M28 -19Q38 -3 28 18" fill="none" stroke="#14181e" strokeWidth="4" strokeLinecap="round" />
      <path d="M28 -19Q38 -3 28 18" fill="none" stroke="#9aa5b6" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M28 -19L9 -0.6L28 18" fill="none" stroke="#e8e2d0" strokeWidth="0.55" />
      <circle cx="28" cy="-19" r="1.5" fill={PAL.brass} /><circle cx="28" cy="18" r="1.5" fill={PAL.brass} />
      {/* drum magazine */}
      <circle cx="16" cy="-9" r="7.4" fill="#a67f34" stroke="#1d130a" strokeWidth="0.8" />
      <circle cx="16" cy="-9" r="5.4" fill="#2a2018" stroke="#d6b062" strokeWidth="0.5" />
      {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={16 + Math.cos(i * 1.047 + c.t) * 3.4} cy={-9 + Math.sin(i * 1.047 + c.t) * 3.4} r="1" fill="#d6b062" />)}
      {gear(5.5, -6.8, 3, 1)}{gear(10, -4.6, 2, 2)}
      <path d="M-1 2L-1 6.4Q2 8 5 6.4L5 2" fill="none" stroke="#14181e" strokeWidth="1" />
      <path d="M1.4 2.2L2.4 5" stroke="#d6b062" strokeWidth="0.8" />
      {/* consecrated bolt */}
      <path d="M4 -4.8L52 -4.8" stroke="#e8edf3" strokeWidth="1.1" /><path d="M52 -4.8L58 -4.8L52 -6.4ZM52 -4.8L58 -4.8L52 -3.2Z" fill={PAL.silver} />
      <circle cx="56" cy="-4.8" r="4.2" fill={PAL.holy} opacity={0.35 * pulse} filter={`url(#${c.uid}-b1)`} />
      <path d="M8 -4.8L12 -6.4M8 -4.8L12 -3.2" stroke={PAL.holy} strokeWidth="0.5" />
    </g>
  );
}
function stakeScabbard(c: DrawCtx): ReactNode {
  return (
    <g>
      {S(c, 'M3 -3.3L58 -2L66 0L58 2L3 3.3Z', '#3a281c', { line: '#120a06', lw: 0.7, k: 1 })}
      <path d="M12 -2.4V2.4M30 -2.2V2.2M48 -1.8V1.8" stroke={PAL.brass} strokeWidth="1.1" />
      <path d="M60 -1.8L67 0L60 1.8Z" fill={PAL.brass} stroke="#120a06" strokeWidth="0.4" />
      <rect x="0" y="-7.5" width="3.2" height="15" rx="1" fill={PAL.brass} stroke="#1d130a" strokeWidth="0.6" />
      {S(c, capsule(P2(-13, 0), P2(0, 0), 1.7, 1.7, 0), PAL.leather, { line: '#1d130a', lw: 0.6, k: 0.6 })}
      <circle cx="-15" cy="0" r="2.5" fill={PAL.brass} stroke="#1d130a" strokeWidth="0.5" /><path d="M-15 -1.4V1.4M-16.4 0H-13.6" stroke="#1d130a" strokeWidth="0.45" />
    </g>
  );
}
function stakeBlade(c: DrawCtx): ReactNode {
  const g = 0.55 + 0.45 * Math.sin(c.t * 5);
  return (
    <g>
      <path d="M2 -2.4L56 -1.2L76 0L56 1.2L2 2.4Z" fill={PAL.holy} opacity={0.22 * g} filter={`url(#${c.uid}-b1)`} transform="scale(1 2.4)" />
      {S(c, 'M2 -3L58 -1.5L77 0L58 1.5L2 3Z', '#dfe5ee', { line: '#2a3340', lw: 0.6, k: 1, rk: 0.6 })}
      <path d="M6 0H60" stroke="#8a97aa" strokeWidth="0.7" />
      {[14, 24, 34, 44, 54].map((x, i) => <path key={x} d={`M${x} -1.2l1.4 1.2l-1.4 1.2M${x + 2.6} -1.4V1.4`} stroke={PAL.holy} strokeWidth="0.5" fill="none" opacity={0.5 + 0.5 * Math.sin(c.t * 4 + i)} />)}
      <rect x="0" y="-7.5" width="3.2" height="15" rx="1" fill={PAL.brass} stroke="#1d130a" strokeWidth="0.6" />
      <circle cx="1.6" cy="-7.8" r="1.6" fill={PAL.brass} /><circle cx="1.6" cy="7.8" r="1.6" fill={PAL.brass} />
      {S(c, capsule(P2(-13, 0), P2(0, 0), 1.7, 1.7, 0), PAL.leather, { line: '#1d130a', lw: 0.6, k: 0.6 })}
      <path d="M-12 -1.6L-10 1.6M-8 -1.6L-6 1.6M-4 -1.6L-2 1.6" stroke="#1d130a" strokeWidth="0.5" />
      <circle cx="-15" cy="0" r="2.5" fill={PAL.brass} stroke="#1d130a" strokeWidth="0.5" /><path d="M-15 -1.4V1.4M-16.4 0H-13.6" stroke="#1d130a" strokeWidth="0.45" />
    </g>
  );
}

export function drawVanHelsing(c: DrawCtx): Layer[] {
  const { def } = c;
  const L: Layer[] = [];
  const legSt = { skin: PAL.skin, thigh: PAL.trousers, shin: PAL.trousers, boot: PAL.boots, bootH: 0.62, r: 1, bootTop: '#3b2a1f', cap: '#3a2819', sole: '#0c0705', footR: 5.2, line: '#0c0705' };
  L.push(leg(c, 'L', legSt), leg(c, 'R', legSt));
  L.push(backHair(c), duster(c), collarNode(c));
  const armSt = { skin: PAL.skin, sleeve: PAL.coat, glove: '#3a281c', cuff: '#4a3223', bracer: PAL.leatherHi, sleeveTo: 0.78, r: 1.02, line: '#0c0e12', handLine: '#150d0a', fat: 1.1 };
  L.push(arm(c, 'L', armSt), arm(c, 'R', armSt));
  L.push(weaponLayer(c, def.weapons.primary, 'primary', (cc) => crossbow(cc)));
  L.push(weaponLayer(c, def.weapons.secondary!, 'secondary', (cc, inHand) => (inHand ? stakeBlade(cc) : stakeScabbard(cc))));
  L.push(head(c));
  void mix; void sstep; void poly; void hil; void shd;
  return L;
}
