// SUN WUKONG v001 — signature abilities (proposed lore). Gold / jade palette.
import { AbilityDef, FxCtx } from '../../core/types';
import { V3, add, madd } from '../../core/math3';
import { glowDot, groundRing, motes } from '../../core/face';
import { ease, clamp } from '../../../../core/math';

const E = ease;
function puff(c: FxCtx, p: V3, r: number, op: number, z: number, tint = '#f8f3e6', sh = '#b9c7e6') {
  const q = c.S.P(p);
  c.S.add(z, `<circle cx="${q.x}" cy="${q.y + r * 0.18}" r="${r}" fill="${sh}" fill-opacity="${op}"/><circle cx="${q.x - r * 0.1}" cy="${q.y - r * 0.1}" r="${r * 0.86}" fill="${tint}" fill-opacity="${op}"/><circle cx="${q.x - r * 0.3}" cy="${q.y - r * 0.34}" r="${r * 0.32}" fill="#fff" fill-opacity="${op * 0.8}"/>`);
}
const expand: AbilityDef = {
  id: 'staff-expansion', label: 'Staff Expansion', frames: 100, clip: 'ability_expand', loreStatus: 'proposed',
  description: 'The needle-fine staff grows to a towering golden-banded pillar; shockwave rings ripple along its length.',
  params: { minScale: 0.18, maxScale: 3.4 },
  vfx: (c) => {
    const { S, sk, p, f, k } = c;
    const L = p.wl || 1, w = sk.weapon;
    const grow = clamp((L - 1) / 2.4) * k;
    const big = c.ap > 0.3 && c.ap < 0.95;
    if (c.side === 'back') { if (big) { groundRing(S, [sk.root[0] + 20, 0, sk.root[2]], 40 + 90 * grow, '#ffe27a', 2.5, 0.7 * grow, -5e4, '#f0b52a'); } return; }
    if (!big && L < 0.9) return;
    for (let i = 0; i < 5; i++) {
      const u = ((f * 0.04 + i / 5) % 1), pt = madd(w.o, w.y, 150 * L * u), q = S.P(pt);
      const rr = 12 + 14 * Math.sqrt(L);
      S.add(850, `<ellipse cx="${q.x}" cy="${q.y}" rx="${rr}" ry="${rr * 0.34}" fill="none" stroke="#ffe27a" stroke-opacity="${(1 - u) * 0.9 * Math.min(1, grow * 2 + 0.2)}" stroke-width="2.6"/>`);
    }
    glowDot(S, madd(w.o, w.y, 150 * L), 22 + 14 * L, '#ffe27a', 0.7 * Math.min(1, L / 2), 840);
    motes(17, 16, (_i, r) => glowDot(S, madd(add(w.o, [(r() - 0.5) * 30, 0, (r() - 0.5) * 30] as V3), w.y, r() * 150 * L), 2 + r() * 2, '#fff2b0', 0.8 * Math.min(1, L / 2), 845));
  },
};
const cloud: AbilityDef = {
  id: 'cloud-movement', label: 'Somersault Cloud', frames: 110, clip: 'ability_cloud', loreStatus: 'proposed',
  description: 'A jade-tinged nimbus swells under his feet and carries him skyward at speed, trailing a wake of cloud puffs.',
  params: { speed: 1.8, height: 44 },
  vfx: (c) => {
    const { S, sk, ap, k, f } = c;
    const g = E.outBack(clamp(ap / 0.2)) * (1 - E.inQuad(clamp((ap - 0.88) / 0.12))) * k;
    if (g <= 0.01) return;
    const base: V3 = [sk.root[0], 36, sk.root[2]];
    const rr = 30 * g;
    if (c.side === 'back') {
      motes(5, 10, (i, r) => { const x = -30 - ((f * 5 + r() * 200) % 220); const q: V3 = [base[0] + x * Math.min(1, ap * 5), 34 + (r() - 0.5) * 20, base[2] + (r() - 0.5) * 40]; puff(c, q, (10 + r() * 10) * g * (1 - Math.abs(x) / 300), 0.7 * g, -700 - i, '#e8f2ff', '#a9bde0'); });
      [[-46, 0, 0.9], [-18, 14, 1.1], [14, -12, 1.2], [44, 6, 0.95], [-30, -18, 0.8], [30, 20, 0.85]].forEach(([dx, dz, s], i) => puff(c, [base[0] + dx * g, base[1] - 4 + Math.sin(f * 0.1 + i) * 2, base[2] + dz * g] as V3, rr * (s as number), g, -500 + i, '#f8f3e6', '#b6c8ec'));
    } else {
      [[-34, 22, 0.7], [0, 28, 0.8], [34, 20, 0.7], [18, -26, 0.6]].forEach(([dx, dz, s], i) => puff(c, [base[0] + dx * g, base[1] - 8 + Math.sin(f * 0.12 + i) * 2, base[2] + dz * g] as V3, rr * (s as number), g, 600 + i, '#fffaf0', '#c6d4f0'));
      for (let i = 0; i < 5; i++) S.line([[base[0] - 60 - i * 26, 60 + i * 22, base[2] + 40] as V3, [base[0] - 130 - i * 26, 60 + i * 22, base[2] + 40] as V3], '#ffffff', 1.6, 610, 0.5 * g);
      glowDot(S, [base[0], base[1] - 10, base[2]] as V3, 60 * g, '#6ee8b8', 0.28, -400);
    }
  },
};
const OFFS = [{ dx: 70, dz: 96 }, { dx: 70, dz: -96 }, { dx: -30, dz: 170 }, { dx: -30, dz: -170 }];
const clones: AbilityDef = {
  id: 'magic-clones', label: 'Magic Clones', frames: 110, clip: 'ability_clones', loreStatus: 'proposed',
  description: 'He plucks a handful of hair, blows it into the air, and four identical Wukongs burst out of golden smoke, each a fraction of a beat behind the original.',
  params: { clones: 4, delayFrames: 4 },
  instances: (ap) => OFFS.map((o, i) => ({ dx: o.dx, dz: o.dz, dt: 5 + i * 4, alpha: clamp((ap - 0.3 - i * 0.025) / 0.04) * (1 - clamp((ap - 0.9) / 0.1)) })),
  vfx: (c) => {
    const { S, sk, ap, f, k } = c;
    if (c.side === 'back') {
      OFFS.forEach((o, i) => {
        const age = (ap - 0.3 - i * 0.025) * 110, g = clamp(age / 14);
        if (age < 0 || age > 22) return;
        const fade = 1 - clamp((age - 8) / 14);
        for (let j = 0; j < 6; j++) puff(c, [sk.root[0] + o.dx + Math.cos(j) * 26 * g, 20 + Math.sin(j * 2.1) * 18 + 20 * g, sk.root[2] + o.dz + Math.sin(j) * 26 * g] as V3, (16 + j * 2) * g, 0.8 * fade * k, -600 + i, '#ffe9a8', '#e0b04a');
      });
    } else {
      if (ap > 0.12 && ap < 0.5) motes(9, 22, (_i, r) => { const t = clamp((ap - 0.2) / 0.3); glowDot(S, add(sk.head.o, [20 + r() * 160 * t, 10 + (r() - 0.5) * 70 * t + 30 * t, (r() - 0.5) * 220 * t] as V3), 2.5 + r() * 2, r() > 0.5 ? '#ffd86a' : '#fff1b8', 0.9 * (1 - t * 0.6), 800); });
      void f;
    }
  },
};
export const ABILITIES: AbilityDef[] = [expand, cloud, clones];
