import React, { type ReactNode } from 'react';
import { add, clamp, f2, h2, lerp, mix, sstep, type Pt } from '../../../core/math';
import type { DrawCtx, Layer } from '../../../core/types';
import { arm, leg, surf, torso } from '../../../render/body';
import { damageMarks } from '../../../render/damage';
import { drawHead, lathe, type FaceStyle, type HeadTools } from '../../../render/face';
import { P2, S, capsule, closed, hil, inView, open, poly, shd, soft } from '../../../render/paint';
import { weaponLayer } from '../../../render/weapon';
import { chain, sample } from '../../../motion/secondary';

export const PAL = {
  skin: '#9db39f', skinShade: '#47594f', robe: '#27314c', robeHi: '#40507a', sage: '#86a58b', linen: '#cbbf9b', sash: '#6b2b2b', jade: '#74b79a', bronze: '#9b7638',
  verdi: '#5f9078', hat: '#15131b', paper: '#dcc77a', ink: '#a3231f', hair: '#8d9396', nail: '#cdc4a6', glow: '#9dffb8',
};

const faceStyle = (): FaceStyle => ({
  skin: PAL.skin, skinShade: PAL.skinShade, line: '#24312b',
  eye: { w: 0.38, h: 0.19, tilt: -0.1, iris: '#d3e4c6', iris2: '#8fae93', sclera: '#e9ecdc', lid: '#1f2b28', lash: 0.9, shadow: '#16241f', shadowH: 1.15, pupil: 'none', irisR: 0.9, glow: '#9dffb8', flick: 0.02, lower: '#2a3a34' },
  eyeY: -0.02, eyeLon: 0.44, brow: { col: '#363c39', th: 1.4, len: 0.66, dy: 0.05 }, nose: 0.7,
  mouth: { y: -0.6, w: 0.3, lip: '#657a6a', line: '#1f2b26', lipFull: 0 },
  hairline: (lon) => 0.62 - 0.1 * Math.abs(lon), hair: PAL.hair, hairShade: '#3a4044', hairCut: -0.3, hairG: 1.06, hairGy: 1.04, ear: 1.1, earPoint: 0.1, lonMax: 1.3,
  marks: (t) => {
    const out: ReactNode[] = [];
    for (const sd of [-1, 1]) {
      const p = t.surf(-0.42, sd * 0.8, 1.0), ca = Math.cos(t.th + sd * 0.8);
      if (ca > 0.12) out.push(<ellipse key={'h' + sd} cx={p.x} cy={p.y} rx={t.R * 0.2 * ca} ry={t.R * 0.36} fill="#1d2e27" opacity="0.38" />);
      const a = t.surf(0.3, sd * 0.95, 1.0), b = t.surf(0.05, sd * 0.7, 1.0), cc = t.surf(-0.15, sd * 0.85, 1.0);
      if (a.vis && b.vis) out.push(<path key={'v' + sd} d={`M${f2(a.x)} ${f2(a.y)}Q${f2(cc.x)} ${f2(cc.y)} ${f2(b.x)} ${f2(b.y)}`} stroke="#3f5a4e" strokeWidth="0.45" fill="none" opacity="0.8" />);
    }
    return <g>{out}</g>;
  },
});

function robe(c: DrawCtx): Layer {
  const { rig } = c;
  const lag = (u: number) => sample(c.hist, clamp(u, 0, 1), (r) => r.j.pelvis).x - rig.j.pelvis.x;
  const body = torso(rig, { t0: -1.55, t1: 1.03, n: 24, ga: 1.2, gb: 1.25, wf: (t) => (t < 0 ? -t * 5 : 0), shift: (t) => (t < 0 ? P2(lag(-t * 1.5) * 0.8 * (-t), 0) : P2(0, 0)) });
  const nodes: ReactNode[] = [];
  nodes.push(S(c, body.d, PAL.robe, { line: '#0c0f19', lw: 1.2, k: 5, rk: 1.4, hatch: true }));
  const facing = Math.cos(rig.yaw + rig.yawChest);
  const seed = 5;
  for (let i = 0; i < 7; i++) {
    const t = lerp(-1.3, 0.8, h2(seed, i)), lon = (h2(seed + 1, i) - 0.5) * 2.6;
    const p = surf(rig, t, lon, 1.22);
    if (p.vis) nodes.push(<ellipse key={'st' + i} cx={p.x} cy={p.y} rx={3 + h2(seed + 2, i) * 4} ry={2 + h2(seed + 3, i) * 3} fill="#141a2a" opacity="0.35" />);
  }
  if (facing > 0.05) {
    const edge: Pt[] = [];
    const pts: [number, number][] = [[1.0, 0.38], [0.8, 0.22], [0.58, -0.08], [0.34, -0.45], [0.1, -0.7], [-0.4, -0.78], [-1.0, -0.78]];
    pts.forEach(([t, lon]) => { const p = surf(rig, t, lon, 1.22); edge.push(P2(p.x, p.y)); });
    nodes.push(<path key="lin" d={open(edge.map((p) => P2(p.x + 0.9, p.y - 0.4)), 1)} stroke={PAL.linen} strokeWidth="3.6" fill="none" strokeLinecap="round" />);
    nodes.push(<path key="tr" d={open(edge, 1)} stroke={PAL.sage} strokeWidth="2.4" fill="none" strokeLinecap="round" />);
    nodes.push(<path key="tr2" d={open(edge, 1)} stroke="#1b2a22" strokeWidth="0.5" fill="none" strokeDasharray="1.6 1.6" opacity="0.7" />);
    // inner linen collar V
    const v = [surf(rig, 1.0, 0.36, 1.2), surf(rig, 0.78, 0.0, 1.2), surf(rig, 1.0, -0.12, 1.2)].map((p) => P2(p.x, p.y));
    nodes.push(S(c, closed(v, 0.4), PAL.linen, { line: '#6a6048', lw: 0.6, k: 1 }));
    // coin string
    const coins: Pt[] = [];
    for (let i = 0; i <= 7; i++) { const u = i / 7; const p = surf(rig, 0.9 - Math.sin(u * Math.PI) * 0.32, lerp(-0.75, 0.75, u), 1.26); if (p.vis) coins.push(P2(p.x, p.y)); }
    if (coins.length > 2) {
      nodes.push(<path key="cs" d={open(coins, 1)} stroke="#2a2218" strokeWidth="0.5" fill="none" />);
      coins.forEach((p, i) => nodes.push(<g key={'cn' + i}><circle cx={p.x} cy={p.y + 1} r="1.9" fill={PAL.bronze} stroke="#2a1d0c" strokeWidth="0.35" /><rect x={p.x - 0.55} y={p.y + 0.45} width="1.1" height="1.1" fill="#1a1208" /></g>));
    }
    // sash + knot + jade bi pendant
    const sash: Pt[] = []; for (let i = 0; i <= 8; i++) { const p = surf(rig, 0.36, lerp(-1.4, 1.4, i / 8), 1.25); if (p.vis) sash.push(P2(p.x, p.y)); }
    if (sash.length > 2) nodes.push(<path key="sa0" d={open(sash, 1)} stroke="#150a0a" strokeWidth="7" fill="none" strokeLinecap="round" />, <path key="sa" d={open(sash, 1)} stroke={PAL.sash} strokeWidth="5.6" fill="none" strokeLinecap="round" />, <path key="sa2" d={open(sash, 1)} stroke="#9a4a42" strokeWidth="0.7" fill="none" strokeDasharray="2 1.5" />);
    const kn = surf(rig, 0.36, 0.25, 1.28);
    const sw = Math.sin(c.t * 2.2) * 1.4, lg = lag(0.6) * 0.8;
    nodes.push(<g key="tails"><path d={`M${f2(kn.x)} ${f2(kn.y)}Q${f2(kn.x - 2 + lg)} ${f2(kn.y + 16)} ${f2(kn.x - 4 + sw + lg)} ${f2(kn.y + 30)}L${f2(kn.x - 0.5 + sw + lg)} ${f2(kn.y + 31)}Q${f2(kn.x + 2 + lg)} ${f2(kn.y + 14)} ${f2(kn.x + 2)} ${f2(kn.y)}Z`} fill={PAL.sash} stroke="#150a0a" strokeWidth="0.6" /><circle cx={kn.x} cy={kn.y} r="2.6" fill={PAL.sash} stroke="#150a0a" strokeWidth="0.6" /></g>);
    const jp = surf(rig, 0.1, -0.35, 1.28);
    nodes.push(<g key="jade"><path d={`M${f2(jp.x)} ${f2(jp.y - 4)}V${f2(jp.y)}`} stroke="#1a1208" strokeWidth="0.6" /><circle cx={jp.x} cy={jp.y + 3} r="3.8" fill={PAL.jade} stroke="#1e3a2f" strokeWidth="0.6" /><circle cx={jp.x} cy={jp.y + 3} r="1.3" fill="#1a1d29" /><path d={`M${f2(jp.x - 2.6)} ${f2(jp.y + 1.6)}a3.4 3.4 0 0 1 3 -1.2`} stroke="#d7fff0" strokeWidth="0.5" fill="none" opacity="0.8" /></g>);
    // frayed hem
    const hem: Pt[] = []; for (let i = 0; i <= 16; i++) { const p = surf(rig, -1.55, lerp(-1.5, 1.5, i / 16), 1.24 + 0.2); if (p.vis) hem.push(P2(p.x + lag(1) * 0.8, p.y)); }
    if (hem.length > 3) nodes.push(<path key="fr" d={'M' + hem.map((p, i) => `${f2(p.x)} ${f2(p.y + (i % 2 ? 3.2 + h2(9, i) * 2.5 : 0))}`).join('L')} stroke={PAL.sage} strokeWidth="1.2" fill="none" strokeLinejoin="round" />);
  } else {
    const seam: Pt[] = []; for (let i = 0; i <= 10; i++) { const p = surf(rig, lerp(0.95, -1.55, i / 10), Math.PI, 1.22); seam.push(P2(p.x, p.y)); }
    nodes.push(<path key="seam" d={open(seam, 1)} stroke="#0c0f19" strokeWidth="0.9" fill="none" opacity="0.8" />);
    const sash: Pt[] = []; for (let i = 0; i <= 8; i++) { const p = surf(rig, 0.36, Math.PI + lerp(-1.4, 1.4, i / 8), 1.25); if (p.vis) sash.push(P2(p.x, p.y)); }
    if (sash.length > 2) nodes.push(<path key="sab" d={open(sash, 1)} stroke={PAL.sash} strokeWidth="5.6" fill="none" strokeLinecap="round" />);
  }
  nodes.push(<g key="dm">{damageMarks(c, '#2e5a3a', '#0a0c12')}</g>);
  return { z: 2.6, key: 'robe', node: <g>{nodes}</g> };
}

function hatNode(t: HeadTools): ReactNode {
  const R = t.R, y0 = R * 0.7;
  const crown = lathe(t, [{ y: y0, rx: R * 1.1, rz: R * 1.16 }, { y: y0 + R * 0.5, rx: R * 1.02, rz: R * 1.06 }, { y: y0 + R * 1.05, rx: R * 0.9, rz: R * 0.95 }, { y: y0 + R * 1.12, rx: R * 0.84, rz: R * 0.88 }], PAL.hat, { n: 14, cap: '#25222e' });
  const band = lathe(t, [{ y: y0 + 0.2, rx: R * 1.13, rz: R * 1.19 }, { y: y0 + R * 0.28, rx: R * 1.1, rz: R * 1.16 }], PAL.sash, { n: 14, cap: PAL.sash });
  const fin = lathe(t, [{ y: y0 + R * 1.08, rx: R * 0.3, rz: R * 0.3 }, { y: y0 + R * 1.34, rx: R * 0.26, rz: R * 0.26 }], PAL.bronze, { n: 8 });
  return <g>{crown}{band}{fin}</g>;
}

function talisman(c: DrawCtx): Layer {
  const { rig } = c;
  const t = ((): HeadTools => null as any);
  void t;
  const th = rig.yaw + rig.yawHead;
  const facing = Math.cos(th);
  const R = rig.P.headR;
  const top = rig.proj(add(rig.j.head.p, rig.fr.head([0, R * 1.0, R * 1.14])));
  const len = 9 + c.pose.fx1 * 3;
  const hw = 3.4 * Math.max(0.3, Math.abs(facing));
  const sway = Math.sin(c.t * 3.6) * 1.1 + (sample(c.hist, 0.8, (r) => r.j.head).x - rig.j.head.x) * 0.9;
  const flip = facing >= 0 ? 1 : -1;
  const bot = P2(top.x + sway * 1.4 * flip, top.y + len);
  const pts = [P2(top.x - hw, top.y), P2(top.x + hw, top.y), P2(bot.x + hw, bot.y), P2(bot.x + hw * 0.4, bot.y - 1.4), P2(bot.x, bot.y + 0.4), P2(bot.x - hw * 0.4, bot.y - 1.2), P2(bot.x - hw, bot.y)];
  const glow = clamp(c.face.glow + c.pose.fx1, 0, 1);
  const nodes = [
    glow > 0.05 ? soft(c, top.x, top.y + len / 2, 9, len * 0.8, '#a8ffb8', glow * 0.7, 'g') : null,
    S(c, poly(pts), PAL.paper, { line: '#7a6a2e', lw: 0.6, k: 1.2 }),
    <path key="m" d={`M${f2(top.x - hw * 0.5)} ${f2(top.y + 3)}l${f2(hw)} 2.2l${f2(-hw)} 2.2l${f2(hw)} 2.2M${f2(top.x)} ${f2(top.y + 1)}v${f2(len - 3)}`} stroke={PAL.ink} strokeWidth="0.75" fill="none" strokeLinecap="round" transform={`translate(${f2(sway * 0.4)} 0)`} />,
    <circle key="s" cx={top.x + sway * 0.5} cy={top.y + len * 0.72} r={f2(2 * Math.max(0.35, Math.abs(facing)))} fill="none" stroke={PAL.ink} strokeWidth="0.7" />,
  ];
  return { z: rig.j.head.d + (facing > 0 ? 12 : 4), key: 'talisman', node: <g>{nodes}</g> };
}

function head(c: DrawCtx): Layer {
  const node = drawHead(c, faceStyle(), {
    front: (t) => {
      const out: ReactNode[] = [];
      for (const sd of [-1, 1]) {
        const pts: Pt[] = [];
        for (let i = 0; i <= 5; i++) { const p = t.surf(lerp(0.4, -0.5, i / 5), sd * (1.05 + Math.sin(i) * 0.08), 1.06); if (p.vis) pts.push(P2(p.x, p.y)); }
        if (pts.length > 2) out.push(<path key={'lk' + sd} d={open(pts, 1)} stroke={PAL.hair} strokeWidth="2.6" fill="none" strokeLinecap="round" />);
        // hat tassel strands
        const base = t.surf(0.1, sd * 1.4, 1.1);
        const lag = sample(t.c.hist, 0.8, (r) => r.j.head).x - t.c.rig.j.head.x;
        const strand: Pt[] = [];
        for (let i = 0; i <= 5; i++) { const u = i / 5; strand.push(P2(base.x + sd * 2 * u + lag * u * 0.9 + Math.sin(t.c.t * 3 + i + sd) * u * 1.0, base.y + u * 26)); }
        out.push(<g key={'ts' + sd}><path d={open(strand, 1)} stroke={PAL.sash} strokeWidth="1.6" fill="none" strokeLinecap="round" /><circle cx={strand[5].x} cy={strand[5].y + 1.2} r="1.6" fill={PAL.bronze} /></g>);
      }
      return <g>{out}</g>;
    },
    wear: hatNode,
  });
  return { z: c.rig.j.head.d + 9, key: 'head', node };
}

function backHair(c: DrawCtx): Layer {
  const { rig } = c;
  const R = rig.P.headR;
  const mk = (sd: number) => chain(c, (r) => { const h = r.j.head; return { x: h.x + sd * R * 0.5, y: h.y + R * 0.2, p: h.p, d: h.d } as any; }, { n: 7, drag: 1.2, wave: 2.2, waveF: 0.5, seed: sd, rest: (i, u) => P2(sd * (R * 0.65 + u * 4) * Math.abs(Math.cos(c.yaw)) * 0.9 - Math.sin(c.yaw) * u * 5, u * 46 + R * 0.1) });
  const a = mk(-1), b = mk(1);
  const cy = Math.cos(c.yaw + rig.yawHead);
  return { z: -cy * 6 - 1, key: 'bhair', node: S(c, closed([...a, ...[...b].reverse()], 0.8), PAL.hair, { line: '#2a2f32', lw: 0.8, k: 3, shade: '#3a4044', hatch: true }) };
}

function ge(c: DrawCtx): ReactNode {
  const p = PAL;
  return (
    <g>
      {S(c, capsule(P2(-54, 0), P2(96, 0), 1.7, 1.5, 0), '#3b2c22', { line: '#0e0906', lw: 0.6, k: 0.8 })}
      {[-40, 30, 80].map((x) => <rect key={x} x={x} y="-2" width="3" height="4" rx="0.6" fill={p.bronze} stroke="#2a1d0c" strokeWidth="0.35" />)}
      <path d="M-56 -2.2L-52 -2.2L-50 0L-52 2.2L-56 2.2Z" fill={p.bronze} />
      {/* spear cap + perpendicular dagger-axe blade */}
      {S(c, 'M96 -2.4L116 -0.2L96 2.4Z', p.verdi, { line: '#1d3a2d', lw: 0.6, k: 1 })}
      {S(c, 'M92 -2.4L108 -2.8L112 -22Q111 -34 98 -38L100 -26L92 -3Z', p.verdi, { line: '#1d3a2d', lw: 0.7, k: 2 })}
      <path d="M101 -6L105 -24" stroke="#cfe9d9" strokeWidth="0.5" opacity="0.7" />
      <circle cx="102" cy="-14" r="2.1" fill="#173026" /><circle cx="102" cy="-14" r="1.1" fill={p.glow} opacity="0.5" />
      <rect x="91" y="-3.6" width="8" height="7.2" rx="1.2" fill={p.bronze} stroke="#2a1d0c" strokeWidth="0.5" />
      <path d={`M93 3Q${90 + Math.sin(c.t * 4) * 2} 14 ${87 + Math.sin(c.t * 4 + 1) * 3} 26L${91 + Math.sin(c.t * 4 + 1) * 3} 26Q94 13 96 3Z`} fill="#8a3b34" stroke="#2a0e0c" strokeWidth="0.4" />
    </g>
  );
}
function bell(c: DrawCtx): ReactNode {
  const sw = Math.sin(c.t * 8) * 6 * clamp(c.pose.fx2, 0, 1);
  return (
    <g>
      {S(c, capsule(P2(-8, 0), P2(2, 0), 1.6, 1.6, 0), '#3b2c22', { line: '#0e0906', lw: 0.5, k: 0.6 })}
      <circle cx="-9.5" cy="0" r="2.2" fill={PAL.bronze} stroke="#2a1d0c" strokeWidth="0.4" />
      <g transform={`rotate(${f2(sw)} 4 0)`}>
        {S(c, 'M2 -3.4L12 -5.4Q22 -7 26 -11.5L28 0L26 11.5Q22 7 12 5.4L2 3.4Z', PAL.bronze, { line: '#2a1d0c', lw: 0.8, k: 2 })}
        <path d="M14 -5.2V5.2M20 -7V7" stroke="#2a1d0c" strokeWidth="0.6" />
        <path d="M6 -2.8Q10 0 6 2.8" stroke={PAL.verdi} strokeWidth="1.2" fill="none" />
        <ellipse cx="28" cy="0" rx="1.8" ry="11.5" fill="#1b140a" stroke="#2a1d0c" strokeWidth="0.5" />
        <circle cx="26" cy="0" r="2" fill={PAL.bronze} />
        <path d="M10 -5.2l2 -3.4M10 5.2l2 3.4" stroke={PAL.sash} strokeWidth="1.2" />
      </g>
    </g>
  );
}

export function drawJiangshi(c: DrawCtx): Layer[] {
  const { def } = c;
  const L: Layer[] = [];
  const legSt = { skin: PAL.skin, thigh: '#bdb190', shin: '#bdb190', boot: '#17141c', bootH: 0.14, r: 1, cap: '#2b2733', sole: '#0a080d', footR: 4.4, toeUp: 5, line: '#0c0a10' };
  L.push(leg(c, 'L', legSt), leg(c, 'R', legSt));
  L.push(backHair(c), robe(c));
  const armSt = { skin: PAL.skin, sleeve: PAL.robe, sleeveTo: 0.74, r: 1.1, wide: 15, droop: 21, trim: PAL.sage, nails: 6.5, nailCol: PAL.nail, line: '#0c0f19', handLine: '#24312b', lagK: 0.9 };
  L.push(arm(c, 'L', armSt), arm(c, 'R', armSt));
  L.push(weaponLayer(c, def.weapons.primary, 'primary', (cc) => ge(cc)));
  L.push(weaponLayer(c, def.weapons.secondary!, 'secondary', (cc) => bell(cc)));
  L.push(head(c), talisman(c));
  void mix; void sstep; void hil; void shd;
  return L;
}
