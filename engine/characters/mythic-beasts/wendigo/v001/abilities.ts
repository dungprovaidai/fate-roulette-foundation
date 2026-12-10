// WENDIGO v001 — signature abilities (proposed lore, pending owner approval). Procedural, deterministic VFX.
import { AbilityDef, FxCtx } from '../../core/types';
import { V3, add } from '../../core/math3';
import { glowDot, groundRing, motes, slash } from '../../core/face';
import { ease, clamp } from '../../../../core/math';
import { PAL } from './rig';

const E = ease;
function spike(c: FxCtx, x: number, z: number, h: number, w: number, col: string) {
  const { S } = c;
  const L: V3[] = [[x - w, 0, z], [x, h, z + w * 0.2], [x + w * 0.2, 0, z - w * 0.8]];
  const R: V3[] = [[x + w * 0.2, 0, z - w * 0.8], [x, h, z + w * 0.2], [x + w, 0, z + w * 0.1]];
  S.poly(L, { c: col, lw: 1, shade: false, bias: 0 }, false);
  S.poly(R, { c: PAL.skinDk === col ? col : '#5fb7dd', lw: 1, shade: false, bias: 0 }, false);
}

const pursuit: AbilityDef = {
  id: 'predatory-pursuit', label: 'Predatory Pursuit', frames: 96, clip: 'ability_pursuit', loreStatus: 'proposed',
  description: 'The Wendigo drops to a long-limbed sprint; stride afterimages and a ribbon of frost mark its path. Eyes streak like cold comets.',
  params: { afterimages: 3, trailLength: 240, ground: 'frost' },
  instances: (ap) => { const e = clamp(Math.min(ap * 8, 1) * Math.min((1 - ap) * 8, 1)); return [1, 2, 3].map((i) => ({ dx: -34 * i * e, dz: 0, dt: 3 * i, alpha: 0.32 / i * e })); },
  vfx: (c) => {
    const { S, sk, ap, k } = c;
    const env = Math.min(1, ap * 8) * Math.min(1, (1 - ap) * 8) * k;
    const z0 = c.side === 'back' ? -900 : 900;
    if (c.side === 'back') {
      // speed streaks
      motes(5, 16, (i, r) => {
        const y = 20 + r() * 260, len = 80 + r() * 160, ph = (c.f * (2.2 + r()) + r() * 300) % 400;
        const a = add(sk.root, [-60 - ph, y, (r() - 0.5) * 120]), b = add(a, [-len * env, 0, 0] as V3);
        S.line([a, b], i % 3 ? '#cfefff' : '#8fdcff', 1.2 + r() * 1.8, z0, 0.55 * env);
      });
      // frost trail on ground
      motes(9, 22, (i, r) => {
        const x = -r() * 260 * env - ((c.f * 4 + i * 20) % 40), z = (r() - 0.5) * 70;
        const h = (10 + r() * 22) * env * Math.max(0, 1 - Math.abs(x) / 280);
        spike(c, sk.root[0] + x, sk.root[2] + z, h, 4 + r() * 3, '#d6f5ff');
      });
      groundRing(S, [sk.root[0] - 40, 0, sk.root[2]], 70, '#bfefff', 2, 0.35 * env, -5e4, '#7ad3f5');
    } else {
      for (const sd of [1, -1]) {
        const e = add(sk.head.o, [20, 22, sd * 12] as V3);
        const trail: V3[] = [e, add(e, [-60 * env, 4, 0]), add(e, [-150 * env, -2, 0])];
        S.line(trail, '#9fefff', 2.6, z0, 0.9 * env);
        glowDot(S, e, 12 * env + 3, PAL.glow, 0.9, z0 + 1);
      }
    }
  },
};

const camo: AbilityDef = {
  id: 'frost-camouflage', label: 'Frost Camouflage', frames: 100, clip: 'ability_camo', loreStatus: 'proposed',
  description: 'Its body dissolves into drifting snow and refracted light; only the hollow eyes and a shimmer of frost remain.',
  params: { minOpacity: 0.1, eyesRemain: 1 },
  bodyAlpha: (ap) => 1 - 0.9 * E.inOutCubic(clamp(ap / 0.3)) * (1 - E.inOutCubic(clamp((ap - 0.78) / 0.2))),
  vfx: (c) => {
    const { S, sk, ap, k } = c;
    const env = E.inOutCubic(clamp(ap / 0.3)) * (1 - E.inOutCubic(clamp((ap - 0.78) / 0.2))) * k;
    if (c.side === 'back') {
      motes(21, 44, (i, r) => {
        const a = r() * 6.28 + c.f * 0.02 * (1 + r()), rr = 40 + r() * 110;
        const p: V3 = [sk.root[0] + Math.cos(a) * rr * 0.6, 20 + r() * 270 + Math.sin(c.f * 0.05 + i) * 8, sk.root[2] + Math.sin(a) * rr * 0.6];
        glowDot(S, p, 2 + r() * 3.5, i % 4 ? '#ffffff' : '#a5e6ff', 0.75 * env, -800);
      });
    } else {
      // heat-haze style bending lines over the body
      motes(33, 10, (_i, r) => {
        const y = 30 + r() * 250, x0 = -50 + r() * 20, w = 50 + r() * 60;
        const a: V3 = [sk.root[0] + x0, y, sk.root[2] + (r() - 0.5) * 20], b: V3 = [a[0] + w, y + Math.sin(c.f * 0.2 + y) * 4, a[2]];
        S.line([a, add(a, [w / 2, Math.sin(c.f * 0.2 + y) * -6, 0] as V3), b], '#e9fbff', 1.4, 850, 0.5 * env);
      });
      // eyes remain
      for (const sd of [1, -1]) glowDot(S, add(sk.head.o, [22, 30, sd * 14] as V3), 9 + 4 * env, PAL.glow, 0.95, 899);
      groundRing(S, [sk.root[0], 0, sk.root[2]], 90 * env + 20, '#e6f8ff', 2, 0.6 * env, -5e4, '#bfefff');
    }
  },
};

const aura: AbilityDef = {
  id: 'freezing-aura', label: 'Freezing Aura', frames: 112, clip: 'ability_aura', loreStatus: 'proposed',
  description: 'A dead-calm cold radiates outward: rings of rime race over the ground, ice spears erupt, and the air itself crystallises.',
  params: { radius: 280, spikes: 16 },
  vfx: (c) => {
    const { S, sk, ap, k } = c;
    const t0 = clamp((ap - 0.28) / 0.25);
    const fade = 1 - clamp((ap - 0.8) / 0.2);
    if (c.side === 'back') {
      const rad = 280 * E.outCubic(t0);
      const cc: V3 = [sk.root[0], 0, sk.root[2]];
      groundRing(S, cc, Math.max(1, rad), '#bdf1ff', 3, 0.9 * fade * k, -5e4 + 2, '#6fcdf3');
      groundRing(S, cc, Math.max(1, rad * 0.62), '#ffffff', 2, 0.7 * fade * k, -5e4 + 3);
      groundRing(S, cc, Math.max(1, rad * 0.3), '#9fe6ff', 2, 0.6 * fade * k, -5e4 + 3);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * 6.28 + 0.3, start = 0.18 + (i % 6) * 0.04;
        const g = E.outBack(clamp((ap - 0.3 - start * 0.3) / 0.22));
        const rr = 110 + (i % 3) * 55;
        if (g > 0) spike(c, cc[0] + Math.cos(a) * rr * Math.min(1, t0 * 1.4), cc[2] + Math.sin(a) * rr * 0.9 * Math.min(1, t0 * 1.4), (30 + (i % 4) * 22) * g * fade, 7 + (i % 3) * 3, i % 2 ? '#e8fbff' : '#bfeeff');
      }
    } else {
      motes(2, 36, (i, r) => {
        const a = r() * 6.28, rr = (40 + r() * 230) * E.outCubic(t0);
        const p: V3 = [sk.root[0] + Math.cos(a) * rr, 8 + ((c.f * (0.7 + r()) + r() * 200) % 170) * t0, sk.root[2] + Math.sin(a) * rr * 0.8];
        glowDot(S, p, 2 + r() * 3, '#e9fbff', 0.8 * fade * k, 800);
      });
      const e = E.outExpo(clamp((ap - 0.28) / 0.08)) * fade;
      slash(S, add(sk.chest.o, [0, 50, 0] as V3), add(sk.chest.o, [0, -90, 0] as V3), 60, 6, '#cff3ff', 0.0 * e, 800);
      glowDot(S, add(sk.chest.o, [10, 0, 0] as V3), 60 * E.outCubic(clamp((ap - 0.2) / 0.3)) * fade, '#8fe3ff', 0.55 * k, 700);
    }
  },
};

export const ABILITIES: AbilityDef[] = [pursuit, camo, aura];
