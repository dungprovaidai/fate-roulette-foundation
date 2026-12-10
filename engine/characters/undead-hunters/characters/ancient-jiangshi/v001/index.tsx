import React, { type ReactNode } from 'react';
import { TAU, clamp, f2, h2, lerp, sstep, window4, type Pt } from '../../../core/math';
import type { AbilityDef, CharacterDef, DrawCtx, ExpressionId, Face, Proportions, WeaponInfo } from '../../../core/types';
import { P2, S, blur, closed, poly } from '../../../render/paint';
import { emitter, flame, shockRing, sigil, tendril, wispStream } from '../../../vfx/fx';
import { PAL, drawJiangshi } from './art';
import { JS_CLIP_ORDER, REST, jiangshiClips } from './clips';

export const P: Proportions = {
  height: 172, headR: 11.2, neck: 7, torso: 50, shoulderW: 20, hipW: 10, chest: [17, 11], waist: [14.5, 9.5], hip: [15.5, 10],
  ua: 30, fa: 27, hand: 10, th: 46, sh: 45, foot: 25, ankle: 7.5,
  rad: { ua: [5, 4], fa: [4, 3], th: [7.8, 5.4], sh: [5.4, 3.7] }, head: { ax: 0.85, ay: 1.08, az: 0.9, jaw: 0.55, chin: 0.05 }, foreGrip: 26,
};

const geW: WeaponInfo = {
  id: 'ge-halberd', name: 'Verdigris Ge (dagger-axe)', len: 116, foreGrip: 26,
  holster: { joint: 'chest', offset: [0, 0, -13], pitch: 1.15, yaw: Math.PI, z: -4 },
  sockets: [{ name: 'blade-tip', dist: 112 }, { name: 'spear-cap', dist: 116 }, { name: 'butt', dist: -54 }],
};
const bellW: WeaponInfo = {
  id: 'spirit-bell', name: 'Bronze Spirit Bell', len: 28, holster: { joint: 'pelvis', offset: [17, -2, 3], pitch: -1.45, yaw: 0.2, z: 3 },
  sockets: [{ name: 'mouth', dist: 28 }, { name: 'handle', dist: -9 }],
};

const expressions: Record<ExpressionId, Partial<Face>> = {
  neutral: { open: 0.82, lid: 0.15, browTilt: 0.2, smile: -0.1, glow: 0.2 },
  angry: { browTilt: -0.8, lid: -0.6, open: 0.95, mouth: 0.35, fang: 0.6, glow: 0.8, smile: -0.5 },
  fearful: { browY: 0.5, browTilt: 0.8, open: 1.2, mouth: 0.25, smile: -0.5, glow: 0.1 },
  confident: { smile: 0.2, browTilt: -0.2, open: 0.85, glow: 0.5 },
  surprised: { open: 1.3, browY: 1, mouth: 0.5, browTilt: 0.2, glow: 0.4 },
  exhausted: { open: 0.4, browTilt: 0.5, smile: -0.3, mouth: 0.1, lookY: -0.5, glow: 0 },
  injured: { open: 0.6, browTilt: 0.7, smile: -0.6, mouth: 0.2, glow: 0, squint: 0.3 },
  signature: { mouth: 0.75, fang: 1, open: 1.1, glow: 1, browTilt: -0.4, lid: -0.3, smile: 0.1, pupil: 0 },
};

const GREEN = '#7dffb0', DEEP = '#1c8a5c';

function leapFx(c: DrawCtx, p: number, t: number) {
  const out: ReactNode[] = [];
  const gm = c.rig.j.groundMid;
  const pts: Pt[] = c.hist.map((r) => ({ x: r.j.chest.x + r.pose.tx, y: r.j.chest.y - r.pose.air * 0 }));
  const speed = Math.abs(c.hist[0].pose.tx - c.hist[c.hist.length - 1].pose.tx) + Math.abs(c.hist[0].pose.air - c.hist[c.hist.length - 1].pose.air);
  if (speed > 3) out.push(tendril(c, 'tr', pts, 6 + Math.min(speed * 0.05, 4), DEEP, '#cfffe5'), tendril(c, 'tr2', pts.map((q) => P2(q.x, q.y + 20)), 4, DEEP, '#bfffdc'), tendril(c, 'tr3', pts.map((q) => P2(q.x, q.y - 22)), 3.4, DEEP, '#bfffdc'));
  const launch = t - 0.75, land = t - 1.55;
  if (launch > 0 && launch < 0.6) out.push(shockRing(c, 'l1', gm.x + 18, gm.y, 8 + launch * 130, GREEN, 1 - launch / 0.6, 0.26, 3));
  if (land > 0 && land < 0.8) {
    const gx = gm.x + 154, u = land / 0.8;
    out.push(shockRing(c, 'l2', gx, gm.y, 10 + u * 120, GREEN, 1 - u, 0.26, 4), shockRing(c, 'l3', gx, gm.y, 6 + u * 70, '#eafff2', 1 - u, 0.26, 2));
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI - 0.1; const L = 30 + h2(2, i) * 40; out.push(<path key={'cr' + i} d={`M${f2(gx)} ${f2(gm.y)}l${f2(Math.cos(a + Math.PI) * L * u)} ${f2(-Math.sin(a) * L * u * 0.25 + 1)}`} stroke="#0d3a28" strokeWidth="1.6" strokeLinecap="round" opacity={1 - u * 0.6} />); }
    out.push(emitter('dust', { seed: 4, n: 26, t: land, life: 0.8, origin: () => ({ x: gx, y: gm.y }), vel: (i) => ({ x: Math.cos(i * 1.9) * 70, y: -20 - h2(8, i) * 50 }), g: 90, size: 2.6, col: '#52776a', start: () => 0 }));
  }
  if (Math.abs(c.pose.air) > 4) out.push(<ellipse key="gs" cx={gm.x + c.pose.tx} cy={gm.y} rx={18} ry={4} fill="#0f5a3c" opacity="0.4" filter={blur(c, 3)} />);
  return <g>{out}</g>;
}

function absorbFx(c: DrawCtx, p: number, t: number) {
  const chest = { x: c.rig.j.chest.x + c.pose.tx, y: c.rig.j.chest.y };
  const aim = ((c.ability?.aim ?? 0) * Math.PI) / 180;
  const src = { x: chest.x + Math.cos(aim) * 118, y: chest.y + Math.sin(aim) * 118 + 10 };
  const on = sstep((p - 0.2) / 0.1) * (1 - sstep((p - 0.82) / 0.12));
  if (on < 0.02) return null;
  const pulse = 0.6 + 0.4 * Math.sin(t * 9);
  return (
    <g opacity={on}>
      <circle cx={src.x} cy={src.y} r={20 * (1 - 0.45 * sstep((p - 0.3) / 0.5))} fill="#ffe58a" opacity="0.28" filter={blur(c, 8)} />
      <circle cx={src.x} cy={src.y} r={8 * (1 - 0.5 * sstep((p - 0.3) / 0.5))} fill="#fff6c8" opacity="0.7" filter={blur(c, 3)} />
      {wispStream(c, 'ws', src, chest, t, 30, '#d4ff6a', '#f4ffc8', 22, 3, 12)}
      {wispStream(c, 'ws2', P2(src.x, src.y - 14), P2(chest.x, chest.y - 6), t + 0.4, 14, GREEN, '#e0fff0', 14, 9, 8)}
      <circle cx={chest.x} cy={chest.y} r={10 + 5 * pulse} fill={GREEN} opacity={0.35 * pulse} filter={blur(c, 3)} />
      <circle cx={chest.x} cy={chest.y} r={3.5} fill="#f0fff6" opacity="0.8" />
    </g>
  );
}

function minion(c: DrawCtx, key: string, x: number, y: number, s: number, t: number, rise: number): ReactNode {
  const hop = Math.abs(Math.sin(t * 4.2 + x)) * 4 * rise;
  const clip = c.n();
  return (
    <g key={key}>
      <clipPath id={clip}><rect x={x - 60} y={y - 160} width="120" height="160" /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <g transform={`translate(${f2(x)} ${f2(y + (1 - rise) * 90 - hop)}) scale(${f2(s)})`}>
          <path d="M-14 0L-11 -46L11 -46L14 0Z" fill="#1d2a22" stroke="#07100b" strokeWidth="1" />
          <path d="M-11 -44L-30 -42L-30 -38L-11 -34M11 -44L30 -42L30 -38L11 -34" fill="#26382d" stroke="#07100b" strokeWidth="1" />
          <circle cx="0" cy="-56" r="8.5" fill="#6f8f7a" stroke="#07100b" strokeWidth="1" />
          <rect x="-9" y="-78" width="18" height="16" rx="2" fill="#0c130f" stroke="#07100b" strokeWidth="1" />
          <rect x="-3" y="-62" width="6" height="12" fill="#d9c46e" stroke="#7a6a2e" strokeWidth="0.5" />
          <circle cx="-3.2" cy="-56" r="1.4" fill={GREEN} /><circle cx="3.2" cy="-56" r="1.4" fill={GREEN} />
          {flame('mf', 0, -78, 4, 11, t * 7 + x, GREEN, '#b8ffd8', '#f0fff6')}
        </g>
      </g>
    </g>
  );
}

function crackAndMinions(c: DrawCtx, p: number, t: number, above: boolean) {
  const g = c.rig.j.groundMid;
  const gx = g.x + c.pose.tx, gy = g.y;
  const a = sstep((p - 0.28) / 0.2) * (1 - sstep((p - 0.9) / 0.1));
  const out: ReactNode[] = [];
  if (!above) {
    out.push(sigil(c, 'sg', gx, gy, 78 * (0.6 + 0.4 * a), t, GREEN, { alpha: a * 0.9, rays: 10 }));
    for (let i = 0; i < 12; i++) { const ang = (i / 12) * TAU + h2(3, i); const L = (30 + h2(4, i) * 60) * a; out.push(<path key={'k' + i} d={`M${f2(gx)} ${f2(gy)}l${f2(Math.cos(ang) * L * 0.5)} ${f2(Math.sin(ang) * L * 0.13)}l${f2(Math.cos(ang + 0.5) * L * 0.5)} ${f2(Math.sin(ang + 0.5) * L * 0.14)}`} stroke="#0a2a1c" strokeWidth="1.8" fill="none" strokeLinecap="round" />); }
    out.push(emitter('fm', { seed: 6, n: 24, t, life: 1.5, origin: (i) => ({ x: gx + (h2(2, i) - 0.5) * 140, y: gy + (h2(3, i) - 0.5) * 14 }), vel: () => ({ x: 0, y: -26 }), size: 1.3, col: GREEN }));
    out.push(minion(c, 'm1', gx - 64, gy + 2, 0.62, t, sstep((p - 0.42) / 0.14)), minion(c, 'm2', gx + 70, gy - 2, 0.6, t + 1, sstep((p - 0.48) / 0.14)), minion(c, 'm3', gx - 22, gy - 12, 0.5, t + 2, sstep((p - 0.55) / 0.14)));
  } else {
    const b = c.sockets['weapon.mouth'];
    const rings = [0.35, 0.57];
    rings.forEach((tp, i) => { const u = (p - tp) / 0.16; if (u > 0 && u < 1 && b) out.push(shockRing(c, 'bw' + i, b.x + c.pose.tx, b.y, 6 + u * 62, '#c9ffe0', (1 - u) * 0.9, 0.8, 2)); });
  }
  return <g>{out}</g>;
}

const abilities: Record<string, AbilityDef> = {
  'supernatural-leap': {
    id: 'supernatural-leap', label: 'Supernatural Leap', clip: 'supernatural-leap', dur: 2.4, proposed: true,
    lore: 'Proposed lore: bound by ritual, the revenant vaults impossible distances, rigid and upright, trailing grave-light.',
    params: { distance: 154, height: 128, color: GREEN }, below: (c, p, t) => leapFx(c, p, t),
  },
  'life-absorb': {
    id: 'life-absorb', label: 'Life-energy Absorption', clip: 'life-absorb', dur: 3.0, proposed: true,
    lore: 'Proposed lore: the revenant drinks the warmth of the living; motes of life-force stream into its chest.',
    params: { reach: 118, color: '#d4ff6a' }, above: (c, p, t) => absorbFx(c, p, t),
  },
  summon: {
    id: 'summon', label: 'Cursed Undead Summoning', clip: 'summon', dur: 3.0, proposed: true,
    lore: 'Proposed lore: the spirit bell tolls; the ground splits and lesser cursed dead rise to serve.',
    params: { minions: 3, color: GREEN },
    below: (c, p, t) => crackAndMinions(c, p, t, false), above: (c, p, t) => crackAndMinions(c, p, t, true),
  },
};
void lerp; void clamp; void window4; void S; void closed; void poly;

export const jiangshiDef: CharacterDef = {
  id: 'ancient-jiangshi', name: 'Ancient Jiangshi', role: 'hunter', version: 'v001', P, rest: REST,
  clips: jiangshiClips(), clipOrder: JS_CLIP_ORDER, defaultClip: 'idle', expressions, abilities,
  weapons: { primary: geW, secondary: bellW }, draw: drawJiangshi,
  portrait: { cx: 2, cy: -150, size: 70, yaw: 20, clip: 'idle', weapon: 'sheathed', expression: 'neutral', t: 1.3 },
  palette: PAL as unknown as Record<string, string>,
  poseNotes: { fx1: 'talisman / energy flare', fx2: 'bell-ring swing & channel glow' },
};
