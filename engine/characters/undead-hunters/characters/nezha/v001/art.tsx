import React, { type ReactNode } from 'react';
import { add, clamp, f2, lerp, mix, sstep, TAU, type Pt } from '../../../core/math';
import type { DrawCtx, Layer } from '../../../core/types';
import { arm, leg, ring, surf, torso } from '../../../render/body';
import { damageMarks } from '../../../render/damage';
import { drawHead, type FaceStyle, type HeadTools } from '../../../render/face';
import { P2, S, capsule, closed, open, poly, shd, soft } from '../../../render/paint';
import { weaponLayer } from '../../../render/weapon';
import { chain, sample } from '../../../motion/secondary';
import { flame, ribbon } from '../../../vfx/fx';

export const PAL = {
  skin: '#f1cba8', skinShade: '#b8705f', hair: '#1a1520', red: '#d8242c', redDeep: '#9d1520', lacquer: '#b3202a', gold: '#f2c14e', goldDeep: '#b27d22', cream: '#f4e7cf',
  creamShade: '#c8b08a', fire: '#ff7a1a', fireHi: '#ffc83a', fireCore: '#fff3b0', iris: '#ff9a1e',
};

const faceStyle = (): FaceStyle => ({
  skin: PAL.skin, skinShade: PAL.skinShade, line: '#7a3a35',
  eye: { w: 0.5, h: 0.34, tilt: 0.16, iris: PAL.iris, iris2: '#c8321a', sclera: '#fffaf0', lid: '#2a1015', lash: 1.2, shadow: '#e0242c', shadowH: 0.55, pupil: 'round', irisR: 1.05, glow: '#ff8a1e', flick: 0.2, lower: '#b8505a' },
  eyeY: -0.04, eyeLon: 0.46, brow: { col: '#1a1520', th: 1.3, len: 0.62, dy: 0.1 }, nose: 0.45,
  mouth: { y: -0.6, w: 0.28, lip: '#d8545a', line: '#7a2a30', lipFull: 0.6 },
  hairline: (lon) => 0.6 - 0.2 * Math.cos(lon * 1.4) * 0 - 0.08 * Math.abs(lon), hair: PAL.hair, hairShade: '#07050a', hairCut: -0.1, hairG: 1.07, hairGy: 1.06, ear: 0.75, earPoint: 0, cheek: '#ff7c80', lonMax: 1.3,
  marks: (t) => {
    const p = t.surf(0.42, 0, 1.02), ca = Math.cos(t.th);
    if (ca < 0.15) return null;
    return <g transform={`translate(${f2(p.x)} ${f2(p.y)}) scale(${f2(ca)} 1)`}><path d="M0 2.6C-2.4 1 -1.4 -1.6 0 -3.8C1.4 -1.6 2.4 1 0 2.6Z" fill={PAL.red} stroke="#7a1018" strokeWidth="0.35" /><path d="M0 1.6C-1 0.8 -0.6 -0.6 0 -1.6C0.6 -0.6 1 0.8 0 1.6Z" fill={PAL.gold} /></g>;
  },
});

// ----------------------------------------------------------------- ribbons ---
function ribbonPts(c: DrawCtx, sd: 1 | -1, n: number, len: number, ctrl: number): Pt[] {
  const { rig, pose } = c;
  const wr = rig.j[sd === 1 ? 'wristL' : 'wristR'];
  const pick = (r: any) => { const s = r.j[sd === 1 ? 'shoulderL' : 'shoulderR']; return { x: s.x, y: s.y + 2, p: s.p, d: s.d }; };
  const base = chain(c, pick, {
    n, drag: 1.25, wave: 6, waveF: 0.9, wavePh: 0.55, seed: sd * 1.7, waveAxis: { x: 0.8, y: 0.6 },
    rest: (i, u) => {
      const v = rig.fr.chest([sd * (7 + u * 9 + u * u * 6), 3 - u * 46 - u * u * 26, -(9 + u * len * 0.5)]);
      const pr = rig.proj(v), o = rig.proj([0, 0, 0]);
      return P2(pr.x - o.x, pr.y - o.y);
    },
  });
  const k = clamp(ctrl, 0, 1);
  if (k > 0.01) {
    const a = base[0];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const dx = wr.x - a.x, dy = wr.y - a.y;
      const L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L;
      const ext = 0.55 + u * 1.9;
      const wob = Math.sin(u * 9 - c.t * 7 + sd) * 12 * u * (1 - 0.35 * u) + Math.sin(u * 4 - c.t * 3) * 8 * u;
      const tgt = P2(a.x + dx * ext + nx * wob * (len / 70), a.y + dy * ext + ny * wob * (len / 70) - Math.sin(u * Math.PI) * 6);
      const w = k * sstep(u * 1.4);
      base[i] = P2(lerp(base[i].x, tgt.x, w), lerp(base[i].y, tgt.y, w));
    }
  }
  void pose;
  return base;
}

function ribbons(c: DrawCtx): Layer[] {
  const { rig, pose } = c;
  const ctrl = pose.fx2;
  const cy = Math.cos(c.yaw + rig.yawChest);
  const z = ctrl > 0.5 ? 22 : -cy * 12 - 3;
  const nodes: ReactNode[] = [];
  for (const sd of [1, -1] as const) {
    const pts = ribbonPts(c, sd, 18, 92 + ctrl * 20, ctrl);
    nodes.push(ribbon(c, 'r' + sd, pts, { w: 4.6, front: PAL.red, back: PAL.redDeep, edge: '#6a0c14', twist: 4.5, phase: sd, taper: 0.35, gold: PAL.gold }));
  }
  const tails: ReactNode[] = [];
  for (const sd of [1, -1] as const) {
    const pick = (r: any) => ({ x: r.j.pelvis.x + sd * 4, y: r.j.pelvis.y + 6, p: r.j.pelvis.p, d: r.j.pelvis.d }) as any;
    const pts = chain(c, pick, { n: 8, drag: 1.3, wave: 3.2, waveF: 1.1, seed: sd * 3, rest: (i, u) => { const v = rig.fr.pelvis([sd * (4 + u * 6), -u * 30, -(7 + u * 12)]); const pr = rig.proj(v), o = rig.proj([0, 0, 0]); return P2(pr.x - o.x, pr.y - o.y); } });
    tails.push(ribbon(c, 't' + sd, pts, { w: 3.2, front: '#f6e2c0', back: '#d9b88a', edge: '#8a5a2a', twist: 3, phase: sd * 2, taper: 0.3 }));
  }
  return [{ z, key: 'ribbons', node: <g>{nodes}</g> }, { z: -cy * 6 - 1, key: 'tails', node: <g>{tails}</g> }];
}

// ------------------------------------------------------------------ wheels ---
function wheels(c: DrawCtx): Layer[] {
  const k = clamp(c.pose.fx1, 0, 1);
  if (k < 0.05) return [];
  const { rig } = c;
  const L: Layer[] = [];
  for (const n of ['L', 'R'] as const) {
    const h = rig.j['heel' + n], t = rig.j['toe' + n];
    const cx = (h.x + t.x) / 2, cy = (h.y + t.y) / 2 + 1.5;
    const rx = 15 * (0.6 + 0.4 * k), ry = rx * 0.3;
    const spin = c.t * 9 * (n === 'L' ? 1 : 1.07);
    const mk = (front: boolean) => {
      const out: ReactNode[] = [];
      const N = 11;
      if (!front) out.push(<ellipse key="glow" cx={cx} cy={cy} rx={rx * 1.3} ry={ry * 1.7} fill={PAL.fire} opacity={0.22 * k} />);
      const arc = front ? `M${f2(cx - rx)} ${f2(cy)}A${f2(rx)} ${f2(ry)} 0 0 0 ${f2(cx + rx)} ${f2(cy)}` : `M${f2(cx - rx)} ${f2(cy)}A${f2(rx)} ${f2(ry)} 0 0 1 ${f2(cx + rx)} ${f2(cy)}`;
      out.push(<path key="r1" d={arc} stroke="#8a3a10" strokeWidth="4.4" fill="none" opacity={k} />, <path key="r2" d={arc} stroke={PAL.gold} strokeWidth="2.4" fill="none" opacity={k} />, <path key="r3" d={arc} stroke={PAL.fireCore} strokeWidth="0.7" fill="none" opacity={k * 0.9} />);
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU + spin;
        const isFront = Math.sin(a) >= 0;
        if (isFront !== front) continue;
        const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
        const sz = (0.55 + 0.45 * Math.sin(c.t * 14 + i * 2.1)) * 9 * k;
        out.push(flame('f' + i, x, y, 2.6 * k, sz, c.t * 12 + i, PAL.fire, PAL.fireHi, PAL.fireCore));
      }
      return <g>{out}</g>;
    };
    L.push({ z: Math.min(h.d, t.d) - 2.5, key: 'wb' + n, node: mk(false) }, { z: Math.max(h.d, t.d) + 3.4, key: 'wf' + n, node: mk(true) });
  }
  return L;
}

// ------------------------------------------------------------------- body ---
function armor(c: DrawCtx): Layer {
  const { rig } = c;
  const nodes: ReactNode[] = [];
  const lag = (u: number) => sample(c.hist, clamp(u, 0, 1), (r) => r.j.pelvis).x - rig.j.pelvis.x;
  // cream under-tunic with collar, lower red bloomer skirt
  const skirt = torso(rig, { t0: -0.52, t1: 0.1, n: 8, ga: 1.18, gb: 1.2, wf: (t) => (t < 0 ? -t * 10 : 0), shift: (t) => (t < 0 ? P2(lag(-t * 2) * 0.7 * (-t / 0.5), 0) : P2(0, 0)) });
  nodes.push(S(c, skirt.d, PAL.redDeep, { line: '#4a0810', lw: 1.1, k: 4, hatch: true }));
  const tunic = torso(rig, { t0: 0.0, t1: 1.04, n: 10, ga: 1.07, gb: 1.1 });
  nodes.push(S(c, tunic.d, PAL.cream, { line: '#7a6040', lw: 1, k: 3.2, shade: PAL.creamShade }));
  const cuirass = torso(rig, { t0: 0.26, t1: 0.93, n: 9, ga: 1.15, gb: 1.18 });
  nodes.push(S(c, cuirass.d, PAL.lacquer, { line: '#4a0810', lw: 1.1, k: 3.4, hatch: true, rim: '#ff8a7a' }));
  const facing = Math.cos(rig.yaw + rig.yawChest);
  if (facing > 0.05) {
    // lamellar scale rows
    for (let r = 0; r < 4; r++) {
      const t = 0.36 + r * 0.14;
      const pts = ring(rig, t, { n: 9, g: 1.18 });
      pts.forEach((p, i) => { if (i < pts.length - 1) { const q = pts[i + 1]; nodes.push(<path key={`sc${r}${i}`} d={`M${f2(p.x)} ${f2(p.y)}Q${f2((p.x + q.x) / 2)} ${f2(Math.max(p.y, q.y) + 3.4)} ${f2(q.x)} ${f2(q.y)}`} stroke="#6a0c14" strokeWidth="0.7" fill="#c2303a" opacity="0.9" />); } });
      nodes.push(<path key={'sr' + r} d={open(pts.map((p) => P2(p.x, p.y)), 1)} stroke={PAL.gold} strokeWidth="0.7" fill="none" opacity="0.8" />);
    }
    // gold edging + breast medallion (lotus)
    for (const t of [0.28, 0.92]) { const pts = ring(rig, t, { n: 8, g: 1.19 }); nodes.push(<path key={'ge' + t} d={open(pts.map((p) => P2(p.x, p.y)), 1)} stroke={PAL.gold} strokeWidth="1.8" fill="none" strokeLinecap="round" />); }
    const m = surf(rig, 0.66, 0, 1.2);
    nodes.push(<g key="med" transform={`translate(${f2(m.x)} ${f2(m.y)}) scale(${f2(Math.max(0.35, facing))} 1)`}><circle r="5.6" fill={PAL.goldDeep} stroke="#4a2a08" strokeWidth="0.5" /><circle r="4.6" fill={PAL.gold} />{[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx="0" cy="-2.2" rx="1.1" ry="2.2" fill="#fff2b8" stroke={PAL.goldDeep} strokeWidth="0.3" transform={`rotate(${i * 60})`} />)}<circle r="1.3" fill={PAL.red} /></g>);
    // front tassets
    for (const lon of [-0.45, 0, 0.45]) {
      const a = surf(rig, 0.1, lon - 0.2, 1.22), b = surf(rig, 0.1, lon + 0.2, 1.22), a2 = surf(rig, -0.38, lon - 0.18, 1.3), b2 = surf(rig, -0.38, lon + 0.18, 1.3);
      nodes.push(<g key={'ts' + lon}>{S(c, poly([P2(a.x, a.y), P2(b.x, b.y), P2(b2.x, b2.y + 2), P2((a2.x + b2.x) / 2, a2.y + 5), P2(a2.x, a2.y + 2)]), PAL.lacquer, { line: '#4a0810', lw: 0.9, k: 1.6 })}<circle cx={(a.x + b.x) / 2} cy={a.y + 6} r="1.2" fill={PAL.gold} /></g>);
    }
    // sash knot
    const sk = surf(rig, 0.24, 0.1, 1.24);
    nodes.push(<g key="knot"><circle cx={sk.x} cy={sk.y} r="2.8" fill={PAL.red} stroke="#6a0c14" strokeWidth="0.5" /><path d={`M${f2(sk.x)} ${f2(sk.y)}l-4 7M${f2(sk.x)} ${f2(sk.y)}l3 8`} stroke={PAL.red} strokeWidth="2" strokeLinecap="round" /></g>);
  } else {
    const seam: Pt[] = []; for (let i = 0; i <= 6; i++) { const p = surf(rig, lerp(0.9, 0.3, i / 6), Math.PI, 1.17); seam.push(P2(p.x, p.y)); }
    nodes.push(<path key="bk" d={open(seam, 1)} stroke={PAL.gold} strokeWidth="1.4" fill="none" />);
  }
  nodes.push(<g key="dm">{damageMarks(c, '#9d1520', '#2a0508')}</g>);
  return { z: 2.6, key: 'armor', node: <g>{nodes}</g> };
}

function pauldrons(c: DrawCtx): Layer[] {
  const { rig } = c;
  return (['L', 'R'] as const).map((n) => {
    const s = rig.j['shoulder' + n], e = rig.j['elbow' + n];
    const sd = n === 'L' ? 1 : -1;
    const dir = P2(e.x - s.x, e.y - s.y);
    const L = Math.hypot(dir.x, dir.y) || 1;
    const out: ReactNode[] = [];
    for (let i = 2; i >= 0; i--) {
      const f = 0.14 + i * 0.12;
      const a = P2(s.x + dir.x / L * 1.5 * i - sd * 1.5, s.y - 2.4 + i * 0.8);
      const b = P2(s.x + dir.x * f + sd * 3.2, s.y + dir.y * f + 2.2);
      out.push(<g key={i}>{S(c, capsule(a, b, 5.6 - i * 0.5, 4.8 - i * 0.5, 0.6), i === 0 ? PAL.gold : PAL.lacquer, { line: '#4a0810', lw: 0.9, k: 1.6 })}</g>);
    }
    out.push(<circle key="rv" cx={s.x + sd * 1.2} cy={s.y - 0.6} r="1" fill={PAL.fireCore} />);
    return { z: (s.d + e.d) / 2 + 4.2, key: 'paul' + n, node: <g>{out}</g> };
  });
}

function buns(t: HeadTools): ReactNode {
  const { c, R } = t;
  const rig = c.rig;
  const out: ReactNode[] = [];
  for (const sd of [-1, 1]) {
    const p = rig.proj(add(rig.j.head.p, rig.fr.head([sd * R * 0.7, P_AY(rig) * R * 0.92, -R * 0.1])));
    const r = R * 0.38;
    out.push(<g key={'b' + sd}>
      {S(c, capsule(P2(p.x, p.y), P2(p.x + 0.01, p.y + 0.01), r, r, 0), PAL.hair, { line: '#07050a', lw: 0.9, k: 2.2, hatch: true, shade: '#07050a' })}
      <path d={`M${f2(p.x - r)} ${f2(p.y + r * 0.1)}Q${f2(p.x)} ${f2(p.y + r * 0.7)} ${f2(p.x + r)} ${f2(p.y + r * 0.1)}`} stroke={PAL.red} strokeWidth="2.6" fill="none" />
      <path d={`M${f2(p.x - r)} ${f2(p.y + r * 0.1)}Q${f2(p.x)} ${f2(p.y + r * 0.7)} ${f2(p.x + r)} ${f2(p.y + r * 0.1)}`} stroke={PAL.gold} strokeWidth="0.7" fill="none" />
      <circle cx={p.x} cy={p.y - r * 0.5} r="1.4" fill={PAL.gold} stroke={PAL.goldDeep} strokeWidth="0.3" />
    </g>);
    const pick = () => ({ x: p.x, y: p.y + r * 0.5 } as any);
    const lagp = sample(c.hist, 0.9, (rr) => rr.j.head);
    const lg = (lagp.x - rig.j.head.x) * 1.0;
    const pts: Pt[] = Array.from({ length: 6 }, (_, i) => { const u = i / 5; return P2(p.x + sd * (r * 0.8 + u * 5) + lg * u, p.y + r * 0.5 + u * 24 + Math.sin(c.t * 4 + i + sd) * u * 1.2); });
    void pick;
    out.push(ribbon(c, 'bl' + sd, pts, { w: 1.9, front: PAL.red, back: PAL.redDeep, edge: '#6a0c14', twist: 2, phase: sd, taper: 0.3 }));
  }
  return <g>{out}</g>;
}
const P_AY = (rig: any) => rig.P.head.ay;

function head(c: DrawCtx): Layer {
  const node = drawHead(c, faceStyle(), {
    front: (t) => {
      const out: ReactNode[] = [];
      for (let i = -3; i <= 3; i++) {
        const lon = i * 0.27;
        const a = t.surf(0.64 - Math.abs(i) * 0.02, lon, 1.08), b = t.surf(0.4 + (i % 2) * 0.07 - Math.abs(i) * 0.03, lon * 1.04, 1.1);
        if (a.vis || b.vis) out.push(<path key={'bg' + i} d={`M${f2(a.x)} ${f2(a.y)}Q${f2((a.x + b.x) / 2 + i * 0.3)} ${f2((a.y + b.y) / 2)} ${f2(b.x)} ${f2(b.y)}`} stroke={PAL.hair} strokeWidth="3.1" fill="none" strokeLinecap="round" />);
      }
      for (const sd of [-1, 1]) {
        const a = t.surf(0.3, sd * 1.0, 1.08), m = t.surf(-0.2, sd * 1.08, 1.1), b = t.surf(-0.72, sd * 0.95, 1.08);
        if (a.vis || b.vis) out.push(<path key={'sl' + sd} d={`M${f2(a.x)} ${f2(a.y)}Q${f2(m.x)} ${f2(m.y)} ${f2(b.x)} ${f2(b.y)}`} stroke={PAL.hair} strokeWidth="3.4" fill="none" strokeLinecap="round" />);
      }
      return <g>{out}</g>;
    },
    wear: buns,
  });
  return { z: c.rig.j.head.d + 9, key: 'head', node };
}

function backHair(c: DrawCtx): Layer {
  const { rig } = c;
  const R = rig.P.headR;
  const mk = (sd: number) => chain(c, (r) => { const h = r.j.head; return { x: h.x + sd * R * 0.55, y: h.y + R * 0.1, p: h.p, d: h.d } as any; }, { n: 5, drag: 1.1, wave: 1.2, waveF: 0.9, seed: sd, rest: (i, u) => P2(sd * (R * 0.7 + u * 1) * Math.abs(Math.cos(c.yaw)) * 0.95 - Math.sin(c.yaw) * u * 3, u * 13 + R * 0.2) });
  const cy = Math.cos(c.yaw + rig.yawHead);
  return { z: -cy * 6 - 1, key: 'bhair', node: S(c, closed([...mk(-1), ...[...mk(1)].reverse()], 0.8), PAL.hair, { line: '#07050a', lw: 0.8, k: 3, shade: '#07050a', hatch: true }) };
}

// --------------------------------------------------------------- weapons ---
function spear(c: DrawCtx): ReactNode {
  const sw = (i: number) => Math.sin(c.t * 5 + i) * 2;
  const g = 0.6 + 0.4 * Math.sin(c.t * 8);
  return (
    <g>
      {S(c, capsule(P2(-44, 0), P2(92, 0), 1.7, 1.5, 0), PAL.lacquer, { line: '#4a0810', lw: 0.6, k: 0.9, rim: '#ff9a8a' })}
      {[-34, 6, 44, 84].map((x) => <rect key={x} x={x} y="-2.2" width="3" height="4.4" rx="0.6" fill={PAL.gold} stroke={PAL.goldDeep} strokeWidth="0.35" />)}
      <path d="M-30 -1.6L-24 1.6L-18 -1.6L-12 1.6L-6 -1.6L0 1.6" stroke={PAL.gold} strokeWidth="0.6" fill="none" />
      <circle cx="-46" cy="0" r="2.6" fill={PAL.gold} stroke={PAL.goldDeep} strokeWidth="0.5" /><circle cx="-47" cy="0" r="1.2" fill={PAL.fireHi} opacity={g} />
      {/* lotus crescent guard */}
      <path d="M92 -2L95 -11Q99 -4 95 0Q99 4 95 11L92 2Z" fill={PAL.gold} stroke={PAL.goldDeep} strokeWidth="0.5" />
      {/* flame-leaf blade */}
      <path d="M96 -3C102 -10 108 -12 112 -9C115 -6 117 -15 126 -17C123 -8 130 -5 146 0C130 5 123 8 126 17C117 15 115 6 112 9C108 12 102 10 96 3Z" fill={PAL.fire} opacity={0.35 * g} transform="scale(1.04 1.3)" />
      {S(c, 'M96 -3C102 -10 108 -12 112 -9C115 -6 117 -15 126 -17C123 -8 130 -5 146 0C130 5 123 8 126 17C117 15 115 6 112 9C108 12 102 10 96 3Z', PAL.gold, { line: PAL.goldDeep, lw: 0.7, k: 1.6, rim: '#fff6c8' })}
      <path d="M98 0C110 -3 124 -2 142 0C124 2 110 3 98 0Z" fill={PAL.fire} opacity="0.85" /><path d="M102 0H138" stroke={PAL.fireCore} strokeWidth="0.7" />
      {/* tassel */}
      <path d={`M93 2.4Q${90 + sw(0)} 12 ${87 + sw(1)} 24Q${93 + sw(2)} 14 ${97} 2.4Z`} fill={PAL.red} stroke="#6a0c14" strokeWidth="0.4" />
      <path d={`M94 2.4Q${95 + sw(3)} 14 ${100 + sw(4)} 22Q${99} 12 ${97} 2.4Z`} fill={PAL.redDeep} />
    </g>
  );
}
function fireRing(c: DrawCtx): ReactNode {
  const a = c.t * 300;
  return (
    <g>
      <circle cx="14" cy="0" r="17" fill={PAL.fire} opacity="0.2" />
      <circle cx="14" cy="0" r="13" fill="none" stroke="#8a3a10" strokeWidth="4.4" />
      <circle cx="14" cy="0" r="13" fill="none" stroke={PAL.gold} strokeWidth="2.6" />
      <circle cx="14" cy="0" r="13" fill="none" stroke={PAL.fireCore} strokeWidth="0.6" strokeDasharray="2 4" transform={`rotate(${f2(a)} 14 0)`} />
      <circle cx="14" cy="0" r="10.3" fill="none" stroke={PAL.fire} strokeWidth="1.4" opacity="0.8" />
      {[0, 1, 2, 3, 4, 5].map((i) => { const an = (i / 6) * TAU + c.t * 7; return flame('rf' + i, 14 + Math.cos(an) * 13, Math.sin(an) * 13, 2.4, 7, c.t * 11 + i, PAL.fire, PAL.fireHi, PAL.fireCore); })}
      <rect x="-1" y="-1.4" width="6" height="2.8" rx="1" fill={PAL.lacquer} stroke="#4a0810" strokeWidth="0.4" />
    </g>
  );
}

export function drawNezha(c: DrawCtx): Layer[] {
  const { def } = c;
  const L: Layer[] = [];
  const legSt = { skin: PAL.skin, thigh: PAL.redDeep, shin: '#a82430', boot: PAL.cream, bootH: 0.52, r: 1.06, bootTop: PAL.gold, cap: PAL.gold, sole: '#5a3a18', footR: 3.9, toeUp: 2.4, line: '#4a0810', flare: 0.12 };
  L.push(leg(c, 'L', legSt), leg(c, 'R', legSt));
  L.push(...wheels(c), ...ribbons(c), backHair(c), armor(c), ...pauldrons(c));
  const armSt = { skin: PAL.skin, sleeve: PAL.cream, sleeveTo: 0.78, r: 1.08, wide: 8.5, droop: 8, trim: PAL.red, bracer: PAL.gold, line: '#7a6040', handLine: '#7a3a35', lagK: 0.9, upperSleeve: PAL.cream };
  L.push(arm(c, 'L', armSt), arm(c, 'R', armSt));
  L.push(weaponLayer(c, def.weapons.primary, 'primary', (cc) => spear(cc)));
  L.push(weaponLayer(c, def.weapons.secondary!, 'secondary', (cc) => fireRing(cc)));
  L.push(head(c));
  void mix; void shd; void soft;
  return L;
}
