// MEDUSA v001 — signature abilities (proposed lore). Procedural, deterministic.
import { AbilityDef, FxCtx } from '../../core/types';
import { V3, add } from '../../core/math3';
import { glowDot, groundRing, motes } from '../../core/face';
import { ease, clamp } from '../../../../core/math';

const E = ease;
const gaze: AbilityDef = {
  id: 'petrifying-gaze', label: 'Petrifying Gaze', frames: 100, clip: 'ability_gaze', loreStatus: 'proposed',
  description: 'Her eyes ignite; a sickly emerald beam sweeps forward and everything it touches drains to cracked grey stone.',
  params: { range: 300, stoneColor: '#9a9a96' },
  vfx: (c) => {
    const { S, sk, ap, k, f } = c;
    const on = E.outCubic(clamp((ap - 0.28) / 0.1)) * (1 - E.inQuad(clamp((ap - 0.82) / 0.18))) * k;
    const e0 = add(sk.head.o, [20, 22, 0] as V3);
    const reach = Math.min(330, c.target[0] + 60);
    const zf = c.side === 'back' ? -700 : 700;
    if (on <= 0.01) return;
    if (c.side === 'back') {
      const a = S.P(e0), b1 = S.P(add(e0, [reach, 18, 56] as V3)), b2 = S.P(add(e0, [reach, -56, -56] as V3));
      const gid = S.id('b');
      S.defs.push(`<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${a.x}" y1="${a.y}" x2="${b1.x}" y2="${b1.y}"><stop offset="0" stop-color="#e8ff5a" stop-opacity=".95"/><stop offset=".5" stop-color="#7fe05a" stop-opacity=".45"/><stop offset="1" stop-color="#3a9a5a" stop-opacity=".05"/></linearGradient>`);
      S.add(zf, `<path d="M${a.x} ${a.y}L${b1.x} ${b1.y}L${b2.x} ${b2.y}Z" fill="url(#${gid})" fill-opacity="${on}"/>`);
      motes(3, 22, (_i, r) => { const t = ((f * 0.03 * (1 + r()) + r()) % 1); S.line([add(e0, [t * reach, (r() - 0.5) * 80 * t, (r() - 0.5) * 80 * t] as V3), add(e0, [t * reach + 40, (r() - 0.5) * 80 * t, (r() - 0.5) * 80 * t] as V3)], '#f3ffb0', 1.4, zf + 1, 0.6 * on); });
    } else {
      for (const sd of [1, -1]) glowDot(S, add(sk.head.o, [20, 22, sd * 7] as V3), 14 * on + 4, '#d7ff4e', 0.95, zf);
      // stone bloom at the end of the beam
      const tc: V3 = add(sk.root, [reach, 100, 0] as V3);
      const q = S.P(tc), g = E.outCubic(clamp((ap - 0.34) / 0.3));
      let s = `<ellipse cx="${q.x}" cy="${q.y}" rx="${70 * g}" ry="${96 * g}" fill="#8f8f8a" fill-opacity="${0.55 * on}"/><ellipse cx="${q.x}" cy="${q.y}" rx="${70 * g}" ry="${96 * g}" fill="none" stroke="#d8d8cc" stroke-opacity="${0.8 * on}" stroke-width="2.5" stroke-dasharray="9 6"/>`;
      motes(8, 14, (_i, r) => { const a = r() * 6.28, d = r() * 60 * g; s += `<path d="M${q.x + Math.cos(a) * d} ${q.y + Math.sin(a) * d * 1.3}l${(r() - 0.5) * 22} ${(r() - 0.5) * 22}" stroke="#2c2c2a" stroke-width="1.6" stroke-opacity="${on}"/>`; });
      S.add(zf - 1, s);
      motes(9, 12, (_i, r) => glowDot(S, add(tc, [(r() - 0.5) * 90 * g, 60 - ((f * (1 + r()) * 1.5 + r() * 100) % 160), (r() - 0.5) * 40] as V3), 3 + r() * 3, '#b9b9ad', 0.8 * on, zf));
    }
  },
};

const strike: AbilityDef = {
  id: 'serpent-strike', label: 'Serpent Strike', frames: 80, clip: 'ability_snake', loreStatus: 'proposed',
  description: 'Every snake in her hair lunges at once on elongated bodies, hissing, fangs bared; venom sprays on impact.',
  params: { reach: 170, snakes: 13 },
  vfx: (c) => {
    const { S, sk, ap, k, f } = c;
    const hit = clamp((f - 24) / 6) * (1 - clamp((f - 36) / 22)) * k;
    if (c.side === 'back') {
      groundRing(S, [sk.root[0] + 10, 0, sk.root[2]], 40 + 70 * clamp(ap * 2), '#8fe05a', 2, 0.35 * hit, -5e4);
      return;
    }
    if (hit <= 0) return;
    const hc = add(sk.head.o, [120, 20, 0] as V3);
    motes(31, 18, (_i, r) => { const t = clamp((f - 24) / 26), a = r() * 6.28; glowDot(S, add(hc, [Math.cos(a) * 60 * t + 40 * t, Math.sin(a) * 50 * t - 20 * t * t * 20, (r() - 0.5) * 40] as V3), 2 + r() * 3, r() > 0.5 ? '#b6ff4a' : '#ffffff', 0.85 * hit, 800); });
    glowDot(S, add(hc, [60, 0, 0] as V3), 46 * hit, '#9cf05a', 0.5, 790);
    for (let i = 0; i < 6; i++) S.line([add(hc, [30 + i * 8, (i - 2.5) * 10, 0] as V3), add(hc, [80 + i * 8, (i - 2.5) * 22, 0] as V3)], '#eaffb0', 1.6, 805, 0.7 * hit);
  },
};

const curse: AbilityDef = {
  id: 'stone-curse', label: 'Stone Curse', frames: 110, clip: 'ability_curse', loreStatus: 'proposed',
  description: 'A gorgon sigil flares on the ground; stone spikes and a creeping grey frost erupt toward the victim, floating pebbles orbit the glyph.',
  params: { sigilRadius: 140, pillars: 9 },
  vfx: (c: FxCtx) => {
    const { S, sk, ap, k, f } = c;
    const g = E.outCubic(clamp((ap - 0.2) / 0.3)) * (1 - E.inQuad(clamp((ap - 0.85) / 0.15))) * k;
    const cc: V3 = [sk.root[0] + 120, 0, sk.root[2]];
    if (c.side === 'back') {
      if (g <= 0) return;
      groundRing(S, cc, 150 * g, '#c9d86a', 3, 0.9, -5e4 + 1, '#44503a');
      groundRing(S, cc, 110 * g, '#e8f09a', 1.6, 0.8, -5e4 + 2);
      groundRing(S, cc, 62 * g, '#e8f09a', 1.6, 0.7, -5e4 + 2);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28 + f * 0.01; S.line([add(cc, [Math.cos(a) * 62 * g, 0, Math.sin(a) * 62 * g] as V3), add(cc, [Math.cos(a + 2.6) * 110 * g, 0, Math.sin(a + 2.6) * 110 * g] as V3)], '#e8f09a', 1.2, -5e4 + 2, 0.7);}
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.28, rr = 70 + (i % 3) * 32, e = E.outBack(clamp((ap - 0.3 - i * 0.015) / 0.2)), x = cc[0] + Math.cos(a) * rr * g, z = cc[2] + Math.sin(a) * rr * g, h = (40 + (i % 4) * 22) * e * g, w = 9 + (i % 3) * 3;
        S.poly([[x - w, 0, z], [x - w * 0.3, h, z], [x + w * 0.4, h * 0.82, z + 3], [x + w, 0, z]] as V3[], { c: i % 2 ? '#8e8e88' : '#a5a59c', lw: 1.3, bias: 0 }, false);
      }
    } else {
      motes(61, 14, (i, r) => { const a = r() * 6.28 + f * 0.03 * (i % 2 ? 1 : -1), rr = 50 + r() * 100; const p: V3 = [cc[0] + Math.cos(a) * rr * g, 30 + r() * 110 + Math.sin(f * 0.1 + i) * 6, cc[2] + Math.sin(a) * rr * g]; S.ell(p, null, [3 + r() * 4, 3 + r() * 3, 3], { c: '#8f8f88', lw: 1, bias: 900 }); });
      for (const sd of [1, -1]) glowDot(S, add(sk.head.o, [20, 22, sd * 7] as V3), 10 * g + 3, '#d7ff4e', 0.8, 899);
    }
  },
};
export const ABILITIES: AbilityDef[] = [gaze, strike, curse];
