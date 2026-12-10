import React from 'react';
import { TAU, clamp, f2, h2, lerp, sstep, window4, type Pt } from '../../../core/math';
import type { AbilityDef, CharacterDef, DrawCtx, ExpressionId, Face, Proportions, WeaponInfo } from '../../../core/types';
import { blur } from '../../../render/paint';
import { emitter, shockRing, sigil } from '../../../vfx/fx';
import { PAL, drawVanHelsing } from './art';
import { REST, VH_CLIP_ORDER, vanHelsingClips } from './clips';

export const P: Proportions = {
  height: 186, headR: 12.6, neck: 9, torso: 55, shoulderW: 23, hipW: 11, chest: [19.5, 12.5], waist: [16, 10.5], hip: [16.5, 10.5],
  ua: 33, fa: 30, hand: 10.5, th: 49, sh: 48, foot: 27, ankle: 8,
  rad: { ua: [6.7, 5.3], fa: [5.3, 3.9], th: [9, 6.3], sh: [6.3, 4.5] }, head: { ax: 0.9, ay: 1.04, az: 0.92, jaw: 0.85, chin: 0.1 }, foreGrip: 22,
};

const crossbowW: WeaponInfo = {
  id: 'helsing-repeater', name: 'Consecrated Repeating Crossbow', len: 58, foreGrip: 22,
  holster: { joint: 'chest', offset: [0, -4, -14], pitch: 0.85, yaw: Math.PI, z: -4 },
  sockets: [{ name: 'muzzle', dist: 58 }, { name: 'rail-mid', dist: 24 }, { name: 'grip', dist: 0 }, { name: 'foregrip', dist: 22 }, { name: 'drum', dist: 14 }],
};
const stakeW: WeaponInfo = {
  id: 'silver-stake-blade', name: 'Silver Stake-blade', len: 77,
  holster: { joint: 'pelvis', offset: [-17, -6, -4], pitch: -1.25, yaw: -2.7, z: -3 },
  sockets: [{ name: 'tip', dist: 77 }, { name: 'guard', dist: 2 }, { name: 'edge-mid', dist: 40 }],
};

const expressions: Record<ExpressionId, Partial<Face>> = {
  neutral: { browTilt: -0.1, open: 0.92 },
  angry: { browTilt: -1, lid: -0.8, open: 0.82, mouth: 0.22, smile: -0.5, squint: 0.4, mouthW: 1.1 },
  fearful: { browY: 0.7, browTilt: 0.7, open: 1.2, pupil: 0.65, mouth: 0.2, smile: -0.4, sweat: 0.8 },
  confident: { smile: 0.35, browTilt: -0.2, lid: -0.2, open: 0.85, lookY: 0.05 },
  surprised: { open: 1.25, browY: 1, pupil: 0.6, mouth: 0.4, browTilt: 0.2 },
  exhausted: { open: 0.45, browY: -0.4, browTilt: 0.4, smile: -0.3, lookY: -0.4, mouth: 0.15, sweat: 0.3 },
  injured: { open: 0.65, browTilt: 0.6, lid: 0.2, smile: -0.55, mouth: 0.15, sweat: 0.5, squint: 0.35 },
  signature: { smile: 0.1, browTilt: -0.7, lid: -0.6, open: 0.78, squint: 0.55, mouth: 0.05, glow: 0.4 },
};

const tipOf = (c: DrawCtx): Pt => { const s = c.sockets['weapon.muzzle'] || c.rig.j.palmR; return { x: s.x + c.pose.tx, y: s.y }; };

function bolts(c: DrawCtx, p: number, t: number) {
  const fire = [0.5, 0.9, 1.3];
  const aim = ((c.ability?.aim ?? 0) * Math.PI) / 180;
  const dir = { x: Math.cos(aim), y: Math.sin(aim) };
  const o = tipOf(c);
  const out: any[] = [];
  const dur = 3.2;
  void p;
  fire.forEach((tf, i) => {
    const a = t - tf;
    if (a < 0) return;
    const d = a * 560;
    const maxD = 250;
    const hit = d >= maxD;
    const dd = Math.min(d, maxD);
    const x = o.x + dir.x * dd, y = o.y + dir.y * dd - i * 0 + (dir.y === 0 ? 0 : 0);
    if (a < 0.1) out.push(<g key={'mf' + i} opacity={1 - a / 0.1}><circle cx={o.x} cy={o.y} r={9} fill="#bff3ff" opacity="0.7" filter={blur(c, 3)} /><path d={`M${f2(o.x)} ${f2(o.y - 8)}L${f2(o.x + 1)} ${f2(o.y)}L${f2(o.x)} ${f2(o.y + 8)}L${f2(o.x - 1)} ${f2(o.y)}Z M${f2(o.x - 10)} ${f2(o.y)}L${f2(o.x)} ${f2(o.y - 1)}L${f2(o.x + 12)} ${f2(o.y)}L${f2(o.x)} ${f2(o.y + 1)}Z`} fill="#fff" /></g>);
    if (!hit) {
      const tl = Math.min(dd, 90);
      out.push(<g key={'bt' + i}><path d={`M${f2(x - dir.x * tl)} ${f2(y - dir.y * tl)}L${f2(x)} ${f2(y)}`} stroke="#6fdcff" strokeWidth="6" strokeLinecap="round" opacity="0.28" /><path d={`M${f2(x - dir.x * tl * 0.5)} ${f2(y - dir.y * tl * 0.5)}L${f2(x)} ${f2(y)}`} stroke="#eaffff" strokeWidth="1.6" strokeLinecap="round" /><circle cx={x} cy={y} r="3.2" fill="#d6f8ff" /></g>);
    } else {
      const ia = a - maxD / 560;
      if (ia < 0.5) {
        const u = ia / 0.5;
        out.push(<g key={'im' + i} opacity={1 - u}><circle cx={x} cy={y} r={6 + 22 * u} fill="#9eeaff" opacity="0.35" filter={blur(c, 3)} /><path d={`M${f2(x)} ${f2(y - 22 * (1 - u * 0.4))}V${f2(y + 22 * (1 - u * 0.4))}M${f2(x - 16 * (1 - u * 0.4))} ${f2(y - 6)}H${f2(x + 16 * (1 - u * 0.4))}`} stroke="#fff" strokeWidth={2.4 * (1 - u)} strokeLinecap="round" /></g>, shockRing(c, 'ir' + i, x, y, 8 + 34 * u, '#8fe6ff', 1 - u, 1, 1.6), emitter('sp' + i, { seed: 40 + i, n: 16, t: ia, life: 0.5, origin: () => ({ x, y }), vel: (k) => ({ x: Math.cos(k * 2.4) * 80, y: Math.sin(k * 2.4) * 80 - 30 }), size: 1.2, col: '#d6f8ff', shape: 'spark', start: () => 0 }));
      }
    }
  });
  void dur;
  return <g>{out}</g>;
}

function wardDome(c: DrawCtx, p: number, t: number) {
  const g = c.rig.j.groundMid;
  const cx = g.x + c.pose.tx, cy = g.y;
  const grow = sstep((p - 0.28) / 0.22) * (1 - sstep((p - 0.9) / 0.1));
  const r = 66;
  return { grow, cx, cy, r, t };
}

const abilities: Record<string, AbilityDef> = {
  'holy-shot': {
    id: 'holy-shot', label: 'Consecrated Projectiles', clip: 'holy-shot', dur: 3.2, proposed: true,
    lore: 'Proposed lore: bolts steeped in blessed silver leave radiant trails and flare into holy light on impact.',
    params: { bolts: 3, range: 250, color: '#8fe6ff' },
    above: (c, p, t) => bolts(c, p, t),
  },
  ward: {
    id: 'ward', label: 'Anti-Vampire Wards', clip: 'ward', dur: 2.6, proposed: true,
    lore: 'Proposed lore: consecrated sigils pressed into the ground raise a barrier that burns the undead who cross it.',
    params: { radius: 66, color: '#ffe6a0' },
    below: (c, p, t) => {
      const w = wardDome(c, p, t);
      const a = sstep((p - 0.28) / 0.15) * (1 - sstep((p - 0.9) / 0.1));
      return <g>{sigil(c, 'wg', w.cx, w.cy, w.r * (0.7 + 0.3 * w.grow), t, '#ffe29a', { alpha: a, rays: 16 })}{sigil(c, 'wg2', w.cx, w.cy, w.r * 0.5 * (0.7 + 0.3 * w.grow), -t * 1.3, '#9fe9ff', { alpha: a * 0.8, rays: 8, inner: false })}</g>;
    },
    above: (c, p, t) => {
      const w = wardDome(c, p, t);
      if (w.grow < 0.01) return null;
      const rr = w.r * w.grow;
      const hh = 120 * w.grow;
      const lines: any[] = [];
      for (let i = -4; i <= 4; i++) lines.push(<path key={'m' + i} d={`M${f2(w.cx + i * rr / 4)} ${f2(w.cy)}Q${f2(w.cx + i * rr / 4 * 1.0)} ${f2(w.cy - hh * (1 - Math.abs(i) / 5))} ${f2(w.cx)} ${f2(w.cy - hh)}`} stroke="#ffe9a8" strokeWidth="0.5" fill="none" opacity="0.35" />);
      return (
        <g opacity={0.9}>
          <path d={`M${f2(w.cx - rr)} ${f2(w.cy)}A${f2(rr)} ${f2(hh)} 0 0 1 ${f2(w.cx + rr)} ${f2(w.cy)}Z`} fill="#fff1c4" opacity={0.1 + 0.05 * Math.sin(t * 6)} />
          <path d={`M${f2(w.cx - rr)} ${f2(w.cy)}A${f2(rr)} ${f2(hh)} 0 0 1 ${f2(w.cx + rr)} ${f2(w.cy)}`} stroke="#ffe29a" strokeWidth="5" fill="none" opacity="0.25" /><path d={`M${f2(w.cx - rr)} ${f2(w.cy)}A${f2(rr)} ${f2(hh)} 0 0 1 ${f2(w.cx + rr)} ${f2(w.cy)}`} stroke="#fff3c8" strokeWidth="1.6" fill="none" />
          {lines}
          {emitter('wm', { seed: 77, n: 30, t, life: 1.4, origin: (i) => ({ x: w.cx + (h2(3, i) - 0.5) * rr * 1.8, y: w.cy - h2(4, i) * 8 }), vel: () => ({ x: 0, y: -34 }), size: 1.1, col: '#fff0b8' })}
          {p > 0.3 && p < 0.42 && shockRing(c, 'wsr', w.cx, w.cy, rr * 1.4 * ((p - 0.3) / 0.12), '#ffe9a8', 1 - (p - 0.3) / 0.12, 0.26, 3)}
        </g>
      );
    },
  },
  'tactical-switch': {
    id: 'tactical-switch', label: 'Tactical Weapon Switching', clip: 'switch-weapon', dur: 1.8, proposed: true,
    lore: 'Proposed lore: practised, mechanical hand-offs between crossbow and stake-blade without breaking stride.',
    params: { from: 'crossbow', to: 'stake-blade' },
    above: (c, p, t) => {
      const h = c.rig.j.palmR;
      const x = h.x + c.pose.tx, y = h.y;
      const k = window4(p, 0.3, 0.4, 0.45, 0.62);
      return (
        <g>
          {k > 0.01 && <g opacity={k}><circle cx={x} cy={y} r={16} fill="#ffe3a0" opacity="0.5" filter={blur(c, 3)} /><path d={`M${f2(x - 22)} ${f2(y)}H${f2(x + 22)}M${f2(x)} ${f2(y - 22)}V${f2(y + 22)}`} stroke="#fff" strokeWidth="1.4" strokeLinecap="round" /></g>}
          {emitter('br', { seed: 12, n: 26, t: t - 0.5, life: 0.6, origin: () => ({ x, y }), vel: (i) => ({ x: Math.cos(i * 2.3) * 90, y: Math.sin(i * 2.3) * 90 - 20 }), g: 160, size: 1.2, col: (i) => (i % 2 ? '#ffd26a' : '#fff1c0'), shape: 'spark', start: () => 0 })}
          {p > 0.4 && p < 0.7 && <path d={`M${f2(x - 30)} ${f2(y - 10)}A34 22 0 0 1 ${f2(x + 30)} ${f2(y - 10)}`} stroke="#bfeeff" strokeWidth="2" fill="none" opacity={1 - (p - 0.4) / 0.3} strokeLinecap="round" />}
        </g>
      );
    },
  },
};
void TAU; void lerp; void clamp;

export const vanHelsingDef: CharacterDef = {
  id: 'van-helsing', name: 'Van Helsing', role: 'protector', version: 'v001', P, rest: REST,
  clips: vanHelsingClips(), clipOrder: VH_CLIP_ORDER, defaultClip: 'idle', expressions, abilities,
  weapons: { primary: crossbowW, secondary: stakeW }, draw: drawVanHelsing,
  portrait: { cx: 2, cy: -158, size: 72, yaw: -22, clip: 'idle', weapon: 'drawn', expression: 'confident', t: 0.5 },
  palette: PAL as unknown as Record<string, string>,
  poseNotes: {},
};
