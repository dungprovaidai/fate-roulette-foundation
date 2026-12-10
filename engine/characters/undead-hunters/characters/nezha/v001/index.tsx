import React, { type ReactNode } from 'react';
import { TAU, clamp, f2, h2, lerp, sstep, window4, type Pt } from '../../../core/math';
import type { AbilityDef, CharacterDef, DrawCtx, ExpressionId, Face, Proportions, WeaponInfo } from '../../../core/types';
import { P2, blur } from '../../../render/paint';
import { crescent, emitter, shockRing, sigil, tendril } from '../../../vfx/fx';
import { PAL, drawNezha } from './art';
import { NZ_CLIP_ORDER, REST, nezhaClips } from './clips';

export const P: Proportions = {
  height: 152, headR: 12.6, neck: 5.5, torso: 41, shoulderW: 15.5, hipW: 8.5, chest: [12.8, 8.4], waist: [10.8, 7.6], hip: [12, 8.2],
  ua: 24, fa: 22, hand: 8.2, th: 36, sh: 35, foot: 20, ankle: 6.5,
  rad: { ua: [4.3, 3.5], fa: [3.5, 2.6], th: [6.3, 4.6], sh: [4.5, 3.2] }, head: { ax: 0.95, ay: 1.0, az: 0.95, jaw: 1.0, chin: 0.0 }, foreGrip: 28,
};

const spearW: WeaponInfo = {
  id: 'celestial-spear', name: 'Celestial Flame Spear', len: 146, foreGrip: 28,
  holster: { joint: 'chest', offset: [0, -2, -11], pitch: 0.95, yaw: Math.PI, z: -4 },
  sockets: [{ name: 'tip', dist: 146 }, { name: 'blade-mid', dist: 118 }, { name: 'butt', dist: -47 }, { name: 'foregrip', dist: 28 }],
};
const ringW: WeaponInfo = {
  id: 'fire-ring', name: 'Wind-fire Ring', len: 30, holster: { joint: 'pelvis', offset: [-11, -3, -3], pitch: -0.3, yaw: 2.4, z: -3 },
  sockets: [{ name: 'centre', dist: 14 }, { name: 'rim', dist: 27 }],
};

const expressions: Record<ExpressionId, Partial<Face>> = {
  neutral: { browTilt: -0.05, open: 1, glow: 0.2 },
  angry: { browTilt: -1, lid: -0.7, open: 0.9, mouth: 0.3, smile: -0.3, mouthW: 1.1, glow: 1, squint: 0.3 },
  fearful: { browY: 0.8, browTilt: 0.8, open: 1.25, pupil: 0.6, mouth: 0.25, smile: -0.5, sweat: 0.8, glow: 0 },
  confident: { smile: 0.8, browTilt: -0.3, lid: -0.2, open: 0.9, mouth: 0.12, glow: 0.6, blush: 0.2 },
  surprised: { open: 1.3, browY: 1, pupil: 0.65, mouth: 0.5, mouthW: 0.7, glow: 0.3 },
  exhausted: { open: 0.45, browY: -0.4, browTilt: 0.5, smile: -0.2, mouth: 0.15, lookY: -0.4, sweat: 0.5 },
  injured: { open: 0.65, browTilt: 0.7, smile: -0.6, mouth: 0.15, sweat: 0.4, squint: 0.3, blush: 0 },
  signature: { smile: 1, mouth: 0.45, mouthW: 1.2, open: 1, browTilt: -0.4, lid: -0.35, glow: 1, blush: 0.4, pupil: 1.1 },
};

function fireTrail(c: DrawCtx, p: number, t: number): ReactNode {
  const out: ReactNode[] = [];
  const g = c.rig.j.groundMid;
  for (const n of ['L', 'R'] as const) {
    const pts: Pt[] = c.hist.map((r) => ({ x: (r.j['heel' + n].x + r.j['toe' + n].x) / 2 + r.pose.tx, y: (r.j['heel' + n].y + r.j['toe' + n].y) / 2 - 2 }));
    const sp = Math.abs(c.hist[0].pose.tx - c.hist[c.hist.length - 1].pose.tx);
    if (sp > 2) out.push(tendril(c, 'ft' + n, pts, 5 + Math.min(sp * 0.04, 5), '#ff6a14', '#fff0a8'));
  }
  const spd = Math.abs(c.hist[0].pose.tx - c.hist[c.hist.length - 1].pose.tx);
  if (spd > 4) out.push(emitter('em', { seed: 3, n: 40, t, life: 0.7, origin: (i) => ({ x: c.rig.j.groundMid.x + c.pose.tx - 6 - h2(2, i) * 30, y: g.y - h2(3, i) * 6 }), vel: (i) => ({ x: -30 - h2(4, i) * 30, y: -30 - h2(5, i) * 40 }), g: 20, size: 1.4, col: (i) => (i % 3 ? '#ffb02a' : '#fff0a0'), shape: 'spark', start: () => 0 }));
  const ig = (p - 0.15) / 0.1;
  if (ig > 0 && ig < 1) out.push(shockRing(c, 'ig', g.x + c.pose.tx, g.y, 10 + ig * 60, '#ff9a2a', 1 - ig, 0.26, 3));
  if (p > 0.72 && p < 0.9) { const u = (p - 0.72) / 0.18; out.push(shockRing(c, 'br', g.x + c.pose.tx, g.y, 8 + u * 54, '#ffd060', 1 - u, 0.26, 2.5)); }
  return <g>{out}</g>;
}

function spearArcs(c: DrawCtx, p: number, t: number): ReactNode {
  const tip = c.sockets['weapon.tip'];
  const ch = { x: c.rig.j.chest.x + c.pose.tx, y: c.rig.j.chest.y };
  const out: ReactNode[] = [];
  [0.4, 0.98, 1.62].forEach((tc, i) => {
    const u = (t - tc) / 0.45;
    if (u < 0 || u > 1) return;
    const e = 1 - Math.pow(1 - u, 2);
    if (i === 1) out.push(crescent(c, 'cr' + i, ch.x + 18, ch.y - 6, 66, -2.4 + e * 2.4, -2.4 + e * 2.4 + 2.2 * (1 - u * 0.3), 22 * (1 - u), '#ff7a1a', '#fff0a8', 1 - u));
    else out.push(crescent(c, 'cr' + i, ch.x + 42, ch.y + 10, 90, -0.9, 0.9, 20 * (1 - u * 0.6), '#ff7a1a', '#fff0a8', (1 - u) * 0.95));
    if (tip) {
      const x = tip.x + c.pose.tx, y = tip.y;
      out.push(<circle key={'tb' + i} cx={x} cy={y} r={8 + 22 * u} fill="#ffb02a" opacity={(1 - u) * 0.6} filter={blur(c, 3)} />, shockRing(c, 'sr' + i, x, y, 6 + u * 48, '#ffd060', 1 - u, 1, 2));
      out.push(emitter('sp' + i, { seed: 8 + i, n: 18, t: t - tc, life: 0.6, origin: () => ({ x, y }), vel: (k) => ({ x: Math.cos(k * 2.1) * 90, y: Math.sin(k * 2.1) * 90 }), g: 80, size: 1.3, col: '#ffcf5a', shape: 'spark', start: () => 0 }));
    }
  });
  return <g>{out}</g>;
}

function ribbonMagic(c: DrawCtx, p: number, t: number): ReactNode {
  const on = sstep((p - 0.1) / 0.1) * (1 - sstep((p - 0.9) / 0.1));
  const out: ReactNode[] = [];
  for (const n of ['L', 'R'] as const) {
    const w = c.rig.j['wrist' + n];
    const x = w.x + c.pose.tx, y = w.y;
    const sp = (n === 'L' ? 1 : -1) * t;
    out.push(sigil(c, 'sg' + n, x, y, 11 + 3 * Math.sin(t * 5), sp * 2, '#ffd060', { sq: 1, rays: 8, alpha: on * 0.9, inner: false }));
    out.push(emitter('gl' + n, { seed: n === 'L' ? 2 : 5, n: 22, t, life: 0.9, origin: () => ({ x, y }), vel: (i) => ({ x: Math.cos(i * 2.4 + t) * 26, y: Math.sin(i * 2.4 + t) * 26 - 8 }), size: 1.1, col: '#ffe08a', start: (i) => i * 0.04 }));
  }
  const g = c.rig.j.groundMid;
  out.push(sigil(c, 'gs', g.x + c.pose.tx, g.y, 54, t, '#ff5a3a', { alpha: on * 0.7, rays: 12 }));
  return <g>{out}</g>;
}

const abilities: Record<string, AbilityDef> = {
  'fire-wheel': {
    id: 'fire-wheel', label: 'Fire-wheel Movement', clip: 'fire-wheel', dur: 3.2, proposed: true,
    lore: 'Proposed lore: twin wheels of divine flame carry the protector over any ground at impossible speed, leaving a burning wake.',
    params: { speed: 150, color: '#ff7a1a' }, below: (c, p, t) => fireTrail(c, p, t),
  },
  'spear-strike': {
    id: 'spear-strike', label: 'Divine Spear Strikes', clip: 'spear-strike', dur: 2.8, proposed: true,
    lore: 'Proposed lore: three consecrated thrusts, each loosing a crescent of heavenly fire along the spear’s line.',
    params: { strikes: 3, color: '#ff7a1a' }, above: (c, p, t) => spearArcs(c, p, t),
  },
  'ribbon-control': {
    id: 'ribbon-control', label: 'Celestial Ribbon Control', clip: 'ribbon-control', dur: 3.0, proposed: true,
    lore: 'Proposed lore: living silk ribbons answer the protector’s hands, lashing, binding and shielding at will.',
    params: { ribbons: 2, color: '#d8242c' }, below: (c, p, t) => ribbonMagic(c, p, t),
  },
};
void TAU; void clamp; void f2; void lerp; void window4; void P2;

export const nezhaDef: CharacterDef = {
  id: 'nezha', name: 'Nezha', role: 'protector', version: 'v001', P, rest: REST,
  clips: nezhaClips(), clipOrder: NZ_CLIP_ORDER, defaultClip: 'idle', expressions, abilities,
  weapons: { primary: spearW, secondary: ringW }, draw: drawNezha,
  portrait: { cx: 3, cy: -126, size: 58, yaw: 22, clip: 'idle', weapon: 'drawn', expression: 'confident', t: 0.5 },
  palette: PAL as unknown as Record<string, string>,
  poseNotes: { fx1: 'fire wheels on (0..1)', fx2: 'ribbon control (ribbons pulled to hands)' },
};
