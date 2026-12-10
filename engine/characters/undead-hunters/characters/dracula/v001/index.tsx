import React, { type ReactNode } from 'react';
import { TAU, clamp, f2, h2, lerp, sstep, window4, type Pt } from '../../../core/math';
import type { AbilityDef, CharacterDef, DrawCtx, ExpressionId, Face, Proportions, WeaponInfo } from '../../../core/types';
import { blur } from '../../../render/paint';
import { bat, emitter, mistCloud, sigil, tendril } from '../../../vfx/fx';
import { DRACULA_CLIP_ORDER, REST, draculaClips } from './clips';
import { PAL, drawDracula } from './art';

export const P: Proportions = {
  height: 192, headR: 12, neck: 8, torso: 54, shoulderW: 19, hipW: 9.5, chest: [16.5, 9.5], waist: [13, 8.2], hip: [14.5, 9.2],
  ua: 32, fa: 29, hand: 9.5, th: 49, sh: 47, foot: 25, ankle: 7.5,
  rad: { ua: [5.4, 4.3], fa: [4.3, 3.1], th: [8.4, 5.8], sh: [5.7, 3.9] }, head: { ax: 0.84, ay: 1.14, az: 0.88, jaw: 0.5, chin: 0.2 }, foreGrip: 0,
};

const cane: WeaponInfo = {
  id: 'ebony-cane', name: 'Ebony Cane (bat-wing pommel)', len: 94, holster: { joint: 'pelvis', offset: [-15, -8, -4], pitch: -1.1, yaw: -0.5, z: -4 },
  sockets: [{ name: 'pommel', dist: -12 }, { name: 'tip', dist: 98 }, { name: 'grip', dist: 0 }],
};
const rapierW: WeaponInfo = {
  id: 'sanguine-rapier', name: 'Sanguine Rapier', len: 104, holster: { joint: 'pelvis', offset: [16, -2, -6], pitch: -1.25, yaw: 0.45, z: -4 },
  sockets: [{ name: 'guard', dist: 2 }, { name: 'tip', dist: 104 }, { name: 'edge-mid', dist: 55 }],
};

const expressions: Record<ExpressionId, Partial<Face>> = {
  neutral: { browTilt: -0.12, lid: -0.1, open: 0.95 },
  angry: { browTilt: -1, lid: -0.85, open: 0.8, mouth: 0.35, fang: 0.9, mouthW: 1.1, smile: -0.35, glow: 0.8, squint: 0.4 },
  fearful: { browY: 0.7, browTilt: 0.8, open: 1.2, pupil: 0.65, mouth: 0.25, smile: -0.5, sweat: 0.8 },
  confident: { smile: 0.55, browTilt: -0.25, lid: -0.25, open: 0.85, fang: 0.3, glow: 0.3, lookY: 0.1 },
  surprised: { open: 1.25, browY: 1, pupil: 0.6, mouth: 0.5, browTilt: 0.2, mouthW: 0.7 },
  exhausted: { open: 0.45, browY: -0.4, browTilt: 0.5, smile: -0.3, lookY: -0.4, mouth: 0.12 },
  injured: { open: 0.65, browTilt: 0.7, lid: 0.25, smile: -0.6, mouth: 0.15, sweat: 0.4, squint: 0.3 },
  signature: { smile: 0.95, mouth: 0.42, fang: 1, lid: -0.55, glow: 1, open: 0.9, browTilt: -0.4, mouthW: 1.25 },
};

// ------------------------------------------------------------------ VFX ---
const chestOf = (c: DrawCtx): Pt => ({ x: c.rig.j.chest.x + c.pose.tx, y: c.rig.j.chest.y });

function batSwarm(c: DrawCtx, p: number, t: number, half: 'back' | 'front'): ReactNode {
  const N = 44;
  const ctr = chestOf(c);
  const s = sstep((p - 0.14) / 0.3) * (1 - sstep((p - 0.66) / 0.26));
  const out: ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const r1 = h2(11, i), r2 = h2(12, i), r3 = h2(13, i), r4 = h2(14, i);
    const th = r1 * TAU + t * (2.4 + r2 * 2.2) * (i % 2 ? 1 : -1) * (0.4 + s);
    const rr = 0.35 + r3 * 0.65;
    const orbX = Math.cos(th) * (18 + 78 * rr) * s;
    const orbY = Math.sin(th) * (14 + 34 * rr) * s + (r4 - 0.35) * 70 * s;
    const bx = (r2 - 0.5) * 30, by = lerp(-70, 60, r4) * 0.9; // start inside body
    const m = sstep(clamp(s * 1.6, 0, 1));
    const x = ctr.x + lerp(bx, orbX, m), y = ctr.y + lerp(by, orbY, m);
    const front = Math.sin(th) >= 0 || s < 0.15;
    if ((half === 'front') !== front) continue;
    const vis = sstep((p - 0.1) / 0.1) * (1 - sstep((p - 0.9) / 0.08));
    if (vis < 0.02) continue;
    const flap = Math.sin(t * (22 + r2 * 8) + r1 * 20);
    const head = (Math.atan2(Math.cos(th) * (i % 2 ? 1 : -1) * 0.5, -Math.sin(th) * (i % 2 ? 1 : -1)) * 180) / Math.PI;
    const sz = (2.6 + r3 * 2.6) * (0.55 + 0.45 * m) * (0.7 + 0.3 * (front ? 1 : 0.7));
    out.push(bat('b' + i, x, y, sz, flap, clamp(head * 0.15, -35, 35) + Math.cos(th) * 10 * s, '#120a1d', '#ff2a4a', vis));
  }
  return <g>{out}</g>;
}

const dissolveOpacity = (p: number) => clamp(1 - sstep((p - 0.12) / 0.18) + sstep((p - 0.82) / 0.12), 0, 1);

function eyesWhileGone(c: DrawCtx, p: number): ReactNode {
  const gone = (1 - dissolveOpacity(p));
  if (gone < 0.05) return null;
  const h = c.rig.j.head;
  const x = h.x + c.pose.tx, y = h.y + Math.sin(c.t * 3) * 1.5 - 10 * window4(p, 0.3, 0.45, 0.6, 0.75);
  return (
    <g opacity={gone}>
      {[-3.4, 3.4].map((dx) => <g key={dx}><ellipse cx={x + dx} cy={y - 1} rx="4.4" ry="2.2" fill="#ff1f45" opacity="0.3" /><path d={`M${f2(x + dx - 2.4)} ${f2(y)}Q${f2(x + dx)} ${f2(y - 2.4)} ${f2(x + dx + 2.4)} ${f2(y - 0.6)}Q${f2(x + dx)} ${f2(y + 0.8)} ${f2(x + dx - 2.4)} ${f2(y)}Z`} fill="#ff3355" /></g>)}
    </g>
  );
}

function bloodTendrils(c: DrawCtx, p: number, t: number): ReactNode {
  const hand = c.rig.j.palmR;
  const org = { x: hand.x + c.pose.tx, y: hand.y };
  const ext = sstep((p - 0.4) / 0.14) * (1 - sstep((p - 0.82) / 0.16));
  const charge = sstep((p - 0.14) / 0.24) * (1 - sstep((p - 0.45) / 0.08));
  const out: ReactNode[] = [];
  const aim = ((c.ability?.aim ?? 0) * Math.PI) / 180;
  const dir = { x: Math.cos(aim), y: Math.sin(aim) };
  const nrm = { x: -dir.y, y: dir.x };
  if (charge > 0.02) {
    out.push(
      <g key="orb" opacity={charge}>
        <circle cx={org.x} cy={org.y} r={7 + 3 * charge} fill="#c1112f" opacity="0.4" filter={blur(c, 3)} />
        <circle cx={org.x} cy={org.y} r={4.2 * charge + 1} fill="#7a0620" stroke="#ff4262" strokeWidth="0.7" />
        <circle cx={org.x - 1.2} cy={org.y - 1.4} r="1.1" fill="#ff9aa8" opacity="0.8" />
      </g>,
      emitter('orbit', { seed: 21, n: 18, t, life: 1.1, origin: (i) => ({ x: org.x + Math.cos(i * 1.7 + t * 3) * 11, y: org.y + Math.sin(i * 1.7 + t * 3) * 6 }), vel: () => ({ x: 0, y: -6 }), size: 1.1, col: '#e8213f' }),
    );
  }
  if (ext > 0.01) {
    for (let k = 0; k < 6; k++) {
      const ang = (k - 2.5) * 0.17;
      const pts: Pt[] = [];
      const Ln = (110 + h2(31, k) * 60) * ext;
      for (let j = 0; j <= 14; j++) {
        const u = j / 14;
        const wob = Math.sin(u * 7 - t * 11 + k * 1.7) * 9 * u * (1 - 0.3 * ext) + Math.sin(u * 3 + k) * 6 * u;
        const along = u * Ln;
        const fan = Math.tan(ang) * along * 0.5;
        pts.push({ x: org.x + dir.x * along + nrm.x * (wob + fan), y: org.y + dir.y * along + nrm.y * (wob + fan) - Math.sin(u * Math.PI) * 6 });
      }
      out.push(tendril(c, 'td' + k, pts, 3.6 - k * 0.2, '#b3102c', '#ff6a82'));
      const tip = pts[pts.length - 1];
      out.push(<circle key={'tp' + k} cx={tip.x} cy={tip.y} r="2.2" fill="#ff8fa0" opacity={ext} />);
    }
    out.push(emitter('drops', { seed: 33, n: 40, t: t, life: 0.9, origin: (i) => ({ x: org.x + dir.x * 40 * h2(5, i), y: org.y + dir.y * 40 * h2(5, i) }), vel: (i) => ({ x: dir.x * 60 * h2(6, i), y: -30 + dir.y * 60 * h2(6, i) }), g: 90, size: 1.2, col: '#d4163a', start: (i) => c.ability ? 1.3 + i * 0.03 : 0 }));
  }
  return <g>{out}</g>;
}

const abilities: Record<string, AbilityDef> = {
  'bat-swarm': {
    id: 'bat-swarm', label: 'Bat Swarm Transformation', clip: 'bat-swarm', dur: 3.2, proposed: true,
    lore: 'Proposed lore: the hunter dissolves into a living storm of bats, travels as a swarm and reassembles where the pursuit demands.',
    params: { bats: 44, radius: 150, color: '#120a1d' },
    below: (c, p, t) => batSwarm(c, p, t, 'back'),
    above: (c, p, t) => <g>{batSwarm(c, p, t, 'front')}{eyesWhileGone(c, p)}</g>,
    body: (p) => ({ opacity: dissolveOpacity(p) }),
  },
  'blood-magic': {
    id: 'blood-magic', label: 'Blood Magic', clip: 'blood-magic', dur: 2.8, proposed: true,
    lore: 'Proposed lore: the hunter bends spilled blood into sigils and barbed tendrils; the cost is paid in the hunter’s own pallor.',
    params: { tendrils: 6, reach: 150, color: '#b3102c' },
    below: (c, p, t) => {
      const g = c.rig.j.groundMid;
      const a = sstep((p - 0.05) / 0.2) * (1 - sstep((p - 0.88) / 0.12));
      return <g>{sigil(c, 'sg', g.x + c.pose.tx, g.y, 62 * (0.5 + 0.5 * a), t, '#d4163a', { alpha: a, rays: 14 })}{emitter('motes', { seed: 7, n: 26, t, life: 1.6, origin: (i) => ({ x: g.x + c.pose.tx + (h2(9, i) - 0.5) * 100, y: g.y + (h2(10, i) - 0.5) * 20 }), vel: () => ({ x: 0, y: -22 }), size: 1, col: '#ff3b5c' })}</g>;
    },
    above: (c, p, t) => bloodTendrils(c, p, t),
  },
  'mist-step': {
    id: 'mist-step', label: 'Mist Movement', clip: 'mist-step', dur: 2.6, proposed: true,
    lore: 'Proposed lore: the hunter unravels into cold mist, flowing through gaps no body could pass, leaving only burning red eyes.',
    params: { distance: 84, color: '#a99bc4' },
    below: (c, p, t) => {
      const g = c.rig.j.chest;
      const a = window4(p, 0.12, 0.35, 0.78, 1);
      const x0 = g.x, x1 = g.x + 84;
      const mid = lerp(x0, x1, sstep((p - 0.4) / 0.28));
      return <g>{mistCloud(c, 'm1', mid + 0, g.y + 30, 62, 46, t, '#b8aed0', a * 1.2, 4)}{mistCloud(c, 'm2', lerp(x0, x1, 0.5), g.y + 55, 70, 24, t * 0.7, '#8e82aa', a * 0.9, 9)}</g>;
    },
    above: (c, p, t) => {
      const hh = c.rig.j.head;
      const mist = window4(p, 0.25, 0.4, 0.6, 0.75);
      const x = hh.x + c.pose.tx;
      return (
        <g>
          {mistCloud(c, 'm3', x, hh.y + 40, 34, 60, t * 1.2, '#d3cde2', mist * 1.1, 2)}
          {mist > 0.05 && [-3.4, 3.4].map((dx) => <g key={dx}><path d={`M${f2(x + dx - 18)} ${f2(hh.y)}L${f2(x + dx)} ${f2(hh.y)}`} stroke="#ff2a4a" strokeWidth="3.5" opacity={mist * 0.35} /><circle cx={x + dx} cy={hh.y} r="1.9" fill="#ff3355" opacity={mist} /></g>)}
        </g>
      );
    },
    body: (p) => ({ opacity: clamp(1 - sstep((p - 0.22) / 0.14) + sstep((p - 0.62) / 0.16), 0, 1), mist: window4(p, 0.1, 0.3, 0.55, 0.85), stretch: 0.5 * window4(p, 0.3, 0.42, 0.5, 0.64) }),
  },
};

export const draculaDef: CharacterDef = {
  id: 'dracula', name: 'Dracula', role: 'hunter', version: 'v001', P, rest: REST,
  clips: draculaClips(), clipOrder: DRACULA_CLIP_ORDER, defaultClip: 'idle', expressions, abilities,
  weapons: { primary: cane, secondary: rapierW }, draw: drawDracula,
  portrait: { cx: 3, cy: -160, size: 66, yaw: 24, clip: 'idle', weapon: 'drawn', expression: 'confident', t: 0.6 },
  palette: PAL as unknown as Record<string, string>,
  poseNotes: { fx1: 'cape flare 0..1.4', fx2: 'left cape wing raised to hand', fx3: 'right cape wing raised to hand', fx4: 'cape layered in front of body' },
};
