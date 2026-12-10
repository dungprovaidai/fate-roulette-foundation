// WEREWOLF v001 — signature abilities (proposed lore). Moonlit silver palette.
import { AbilityDef } from '../../core/types';
import { V3, add } from '../../core/math3';
import { glowDot, groundRing, motes, slash } from '../../core/face';
import { ease, clamp } from '../../../../core/math';
import { PAL } from './rig';

const E = ease;
const regen: AbilityDef = {
  id: 'rapid-regeneration', label: 'Rapid Regeneration', frames: 100, clip: 'ability_regen', loreStatus: 'proposed',
  description: 'Silver threads of light stitch torn flesh closed; wounds knit in seconds and the Werewolf rises restored.',
  params: { healRate: 1 },
  pose: (ap, p) => ({ ...p }),
  vfx: (c) => {
    const { S, sk, ap, k } = c;
    const heal = E.inOutQuad(clamp((ap - 0.12) / 0.6));
    const env = Math.min(1, ap * 8) * (1 - clamp((ap - 0.85) / 0.15)) * k;
    if (c.side === 'back') {
      groundRing(S, [sk.root[0], 0, sk.root[2]], 70 + 20 * Math.sin(c.f * 0.2), PAL.moon, 2, 0.6 * env, -5e4, '#7fb6e8');
      motes(14, 30, (i, r) => {
        const a = r() * 6.28, rr = 20 + r() * 60, hgt = ((c.f * (1.2 + r()) + r() * 200) % 220);
        glowDot(S, [sk.root[0] + Math.cos(a) * rr, 10 + hgt, sk.root[2] + Math.sin(a) * rr] as V3, 2 + r() * 3, i % 3 ? '#e8f6ff' : '#9fe0ff', 0.8 * env, -800);
      });
    } else {
      // wounds closing (jagged glowing gashes shrink to nothing) + stitch threads
      const ch = sk.chest;
      for (let i = 0; i < 4; i++) {
        const a: V3 = add(ch.o, [8 + i * 4, 22 - i * 12, (i - 1.5) * 12] as V3);
        const len = 26 * (1 - heal) * (i % 2 ? 1 : 0.8);
        if (len > 1) S.line([add(a, [0, len, 0] as V3), add(a, [3, len * 0.3, 0] as V3), add(a, [-2, -len * 0.4, 0] as V3), add(a, [0, -len, 0] as V3)], '#d63a50', 2.6, 900, 0.9);
        S.line([add(a, [0, 30, 0] as V3), add(a, [0, -30, 0] as V3)], '#eaf8ff', 1.6, 901, 0.8 * env * Math.sin(Math.PI * heal));
        glowDot(S, a, 18 * env, '#b8e6ff', 0.55 * Math.sin(Math.PI * heal), 899);
      }
      glowDot(S, add(sk.chest.o, [10, 0, 0] as V3), 70 * env, '#9fd7ff', 0.4, 850);
    }
  },
};
const claws: AbilityDef = {
  id: 'claw-assault', label: 'Claw Assault', frames: 96, clip: 'ability_claws', loreStatus: 'proposed',
  description: 'A relentless alternating flurry; each rake leaves a luminous silver crescent and raked furrows in the ground.',
  params: { hits: 5, interval: 14 },
  vfx: (c) => {
    const { S, sk, f, k } = c;
    if (c.side === 'back') return;
    for (let i = 0; i < 5; i++) {
      const t0 = 18 + i * 14, age = (f - t0) / 12;
      if (age < 0 || age > 1.2) continue;
      const side = i % 2 ? 1 : -1, grow = E.outExpo(clamp(age * 2.2)), fade = 1 - clamp((age - 0.3) / 0.9);
      const cx = sk.root[0] + 80 + i * 6, cy = 120 + (i % 3) * 14;
      const ang = side * (0.7 - (i % 3) * 0.3);
      const a: V3 = [cx - Math.sin(ang) * 70 * grow, cy + Math.cos(ang) * 70 * grow, 14 * side];
      const b: V3 = [cx + Math.sin(ang) * 70 * grow, cy - Math.cos(ang) * 70 * grow, -14 * side];
      slash(S, a, b, 26 * side, 13 * (1 - age * 0.4), '#bfe6ff', 0.9 * fade * k, 880);
      slash(S, add(a, [4, -3, 0] as V3), add(b, [4, -3, 0] as V3), 20 * side, 4, '#ffffff', 0.9 * fade * k, 881);
      motes(40 + i, 6, (_j, r) => glowDot(S, add(b, [r() * 20 * age, (r() - 0.5) * 30, 0] as V3), 2 + r() * 2, '#ffffff', 0.8 * fade, 890));
    }
  },
};
const guard: AbilityDef = {
  id: 'protective-transformation', label: 'Protective Transformation', frames: 120, clip: 'ability_guard', loreStatus: 'proposed',
  description: 'The Werewolf rears up into guardian form: fur flares silver, a moonlit aegis dome forms and a crescent halo crowns the pack-defender.',
  params: { domeRadius: 190 },
  vfx: (c) => {
    const { S, sk, ap, k } = c;
    const g = E.outCubic(clamp((ap - 0.28) / 0.25)) * (1 - E.inQuad(clamp((ap - 0.85) / 0.15))) * k;
    const cc = add(sk.root, [0, 120, 0] as V3);
    if (c.side === 'back') {
      glowDot(S, cc, 230 * g, '#7fb6ff', 0.4, -900);
      groundRing(S, [sk.root[0], 0, sk.root[2]], 190 * g, '#cfe9ff', 3, 0.9, -5e4, '#4a82c4');
      groundRing(S, [sk.root[0], 0, sk.root[2]], 140 * g, '#ffffff', 1.5, 0.5, -5e4);
    } else {
      const q = S.P(cc);
      const r = 185 * g;
      S.add(950, `<ellipse cx="${q.x}" cy="${q.y}" rx="${r}" ry="${r * 1.04}" fill="#9fd0ff" fill-opacity="${0.1 * g}" stroke="#d6ecff" stroke-opacity="${0.8 * g}" stroke-width="3"/><ellipse cx="${q.x}" cy="${q.y}" rx="${r * 0.9}" ry="${r * 0.94}" fill="none" stroke="#ffffff" stroke-opacity="${0.25 * g}" stroke-width="1.5" stroke-dasharray="6 10"/>`);
      const m = S.P(add(sk.head.o, [0, 120, 0] as V3));
      S.add(951, `<g transform="translate(${m.x} ${m.y}) scale(${g})"><circle r="22" fill="#e8f5ff" fill-opacity=".95"/><circle cx="9" cy="-4" r="19" fill="#0e1a36"/><circle r="40" fill="${S.glow('#9fd7ff')}"/></g>`);
      motes(77, 24, (i, r) => { const a = r() * 6.28; glowDot(S, [sk.root[0] + Math.cos(a) * 150 * g, 40 + ((c.f * (1 + r()) + i * 30) % 190), sk.root[2] + Math.sin(a) * 120 * g] as V3, 2 + r() * 2.5, '#e6f5ff', 0.8 * g, 940); });
    }
  },
};
export const ABILITIES: AbilityDef[] = [regen, claws, guard];
