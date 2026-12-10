// Cú Chulainn signature abilities (PROPOSED lore — not approved). Each is a configurable, deterministic VFX timeline.
import { AbilityDef, FxCtx } from '../../../../engine/studio/character';
import { glow, rgba } from '../../../../engine/studio/paint';
import { V } from '../../../../engine/studio/math3';
import { additive, auraFlames, flame, lightning, motes, pathTrail, ringWave, sigil, sparks, sstep, vignette, speedLines } from '../../../../engine/studio/fxlib';
import { rng } from '../../../../engine/core/math';
import { GAE_BOLG } from './weapon';
import { weaponPt } from '../../../../engine/studio/weaponkit';

const tipOf = (ev: any) => weaponPt(ev.sol, GAE_BOLG, GAE_BOLG.length);
const tipAt = (c: FxCtx, T: number) => c.screen(tipOf(c.at(T - c.t)));
const aimDir = (c: FxCtx, T: number) => {
  const e = c.at(T - c.t), a = c.screen(weaponPt(e.sol, GAE_BOLG, 20)), b = c.screen(tipOf(e));
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
};

const precision: AbilityDef = {
  id: 'precision-spear', name: 'Precision Spear Combat', clip: 'precision', duration: 2.4, tail: 0.6, lore: 'proposed',
  summary: 'Three measured thrusts — high, low, killing blow — each telegraphed by a gold aim-line and punctuated by a focus reticle.',
  params: { color: '#ffd27a', accent: '#ff4a3a', hits: '0.42,0.7,1.0' },
  draw(c) {
    const { g, scale: S } = c; const col = c.params.color as string, acc = c.params.accent as string;
    const hits = String(c.params.hits).split(',').map(Number);
    if (c.layer === 'back') {
      const a = sstep(0, 0.3, c.t) * (1 - sstep(1.9, 2.4, c.t));
      sigil(g, c.ground.x, c.ground.y, 130 * S, 26 * S, c.t * 0.5, col, 0.5 * a, { rings: 2, star: [7, 3], glyphs: 14, ticks: 56 });
      return;
    }
    pathTrail(c, tipOf, 0.28, 16, acc, 10 * S, 0.85, '#fff2d0');
    hits.forEach((T, i) => {
      const dt = c.t - T, pre = T - c.t;
      const dir = aimDir(c, T), tip = tipAt(c, T);
      if (pre > 0 && pre < 0.28) { // aim line + converging focus ring
        const a = 1 - pre / 0.28;
        const x2 = tip.x + dir.x * 220 * S, y2 = tip.y + dir.y * 220 * S;
        const gr = g.createLinearGradient(tip.x, tip.y, x2, y2); gr.addColorStop(0, rgba(col, 0.9 * a)); gr.addColorStop(1, rgba(col, 0));
        additive(g, () => { g.strokeStyle = gr; g.lineWidth = 1.6; g.setLineDash([10, 6]); g.beginPath(); g.moveTo(tip.x, tip.y); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); });
        ringWave(g, tip.x + dir.x * 110 * S, tip.y + dir.y * 110 * S, 1 - pre / 0.28 > 0 ? 60 * S * (pre / 0.28) + 8 : 8, 60 * S * (pre / 0.28) + 8, 0.3, col, 2, a);
      }
      if (dt >= 0 && dt < 0.55) {
        const q = dt / 0.55, hx = tip.x + dir.x * 14 * S, hy = tip.y + dir.y * 14 * S;
        additive(g, () => { glow(g, hx, hy, 70 * S * (1 - q * 0.4), acc, 0.7 * (1 - q)); g.strokeStyle = rgba(col, 1 - q); g.lineWidth = 2; for (const r of [26, 40]) { g.beginPath(); g.arc(hx, hy, r * S * (0.6 + q * 0.6), 0, 7); g.stroke(); } g.beginPath(); for (const a of [0, 1.57, 3.14, 4.71]) { g.moveTo(hx + Math.cos(a) * 18 * S, hy + Math.sin(a) * 18 * S); g.lineTo(hx + Math.cos(a) * 58 * S, hy + Math.sin(a) * 58 * S); } g.stroke(); });
        sparks(g, hx, hy, 22, 31 + i, q, 140 * S, 60 * S, i === 2 ? '#ffffff' : col, 2.4);
        if (i === 2) ringWave(g, hx, hy, 190 * S, 190 * S, q, acc, 6);
      }
    });
  },
};

const gae: AbilityDef = {
  id: 'gae-bolg-strike', name: 'Gáe Bolg — Barbed Strike', clip: 'gaebolg', duration: 2.6, tail: 0.8, lore: 'proposed',
  summary: 'Crimson energy coils round the spear; a barbed spirit-lance leaves the point, bursts into seven thorns on impact.',
  params: { color: '#ff3a2e', core: '#ffd8b0', range: 620 },
  bodyFx: (t) => ({ glow: sstep(0.4, 1.1, t) * (1 - sstep(1.6, 2.4, t)) }),
  draw(c) {
    const { g, scale: S, t } = c; const col = c.params.color as string, core = c.params.core as string, range = (c.params.range as number) * S;
    const tip = c.sock('weaponTip');
    const REL = 1.15;
    if (c.layer === 'back') {
      if (t > 0.3 && t < REL + 1) sigil(g, c.ground.x, c.ground.y, 120 * S, 24 * S, -t, col, 0.6 * sstep(0.3, 0.7, t) * (1 - sstep(1.8, 2.4, t)), { rings: 2, star: [7, 2], glyphs: 7 });
      return;
    }
    if (t > 0.45 && t < REL) { // charge: thorn spiral converging on the point
      const q = sstep(0.45, REL, t); const r = rng(5);
      additive(g, () => { for (let i = 0; i < 14; i++) { const a = r() * 6.28 + t * 6, d = (1 - q) * (40 + r() * 90) * S + 6; const x = tip.x + Math.cos(a) * d, y = tip.y + Math.sin(a) * d * 0.7; g.strokeStyle = rgba(i % 3 ? col : core, 0.8); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(tip.x + (x - tip.x) * 0.55, tip.y + (y - tip.y) * 0.55); g.stroke(); } glow(g, tip.x, tip.y, (20 + 50 * q) * S, col, 0.35 + 0.5 * q); });
    }
    if (t >= REL && t < REL + 1.1) {
      const dir = aimDir(c, REL), s0 = tipAt(c, REL), q = t - REL, fly = Math.min(1, q / 0.3), x = s0.x + dir.x * range * fly, y = s0.y + dir.y * range * fly;
      const bx = s0.x + dir.x * range * Math.max(0, fly - 0.35), by = s0.y + dir.y * range * Math.max(0, fly - 0.35);
      if (fly < 1) { // flying spirit-lance
        additive(g, () => { const gr = g.createLinearGradient(bx, by, x, y); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(1, rgba(core, 0.95)); g.strokeStyle = gr; g.lineWidth = 12 * S; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, by); g.lineTo(x, y); g.stroke(); glow(g, x, y, 46 * S, col, 0.8); });
        for (let k = 0; k < 5; k++) lightning(g, { x: bx + (x - bx) * k * 0.2, y: by + (y - by) * k * 0.2 }, { x: x - dir.x * 10, y: y - dir.y * 10 + (k % 2 ? 22 : -22) * S }, 60 + k + Math.floor(t * 30), col, 1.6 * S, 0.18, 1, 0.8);
        speedLines(g, (bx + x) / 2, (by + y) / 2, Math.atan2(dir.y, dir.x), 12, 160 * S, 90 * S, 4, q * 3, core, 0.7);
      } else { // impact: seven thorns, ground crack, shock
        const iq = Math.min(1, (q - 0.3) / 0.7), ix = s0.x + dir.x * range, iy = s0.y + dir.y * range;
        const grow = sstep(0, 0.25, iq), fade = 1 - sstep(0.55, 1, iq);
        additive(g, () => {
          glow(g, ix, iy, 120 * S * (1 - iq * 0.5), col, 0.6 * fade);
          for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283 - 1.2 + 0.2 * Math.sin(k * 5), L = (90 + 60 * ((k * 37) % 5) / 4) * S * grow; const px = Math.cos(a + 1.57) * 9 * S, py = Math.sin(a + 1.57) * 9 * S; g.fillStyle = rgba(k % 2 ? col : core, 0.85 * fade); g.beginPath(); g.moveTo(ix + px, iy + py); g.quadraticCurveTo(ix + Math.cos(a) * L * 0.5 + px * 0.3, iy + Math.sin(a) * L * 0.5 + py * 0.3 - 10 * S, ix + Math.cos(a + 0.18) * L, iy + Math.sin(a + 0.18) * L); g.quadraticCurveTo(ix + Math.cos(a) * L * 0.4 - px * 0.3, iy + Math.sin(a) * L * 0.4 - py * 0.3, ix - px, iy - py); g.fill(); }
        });
        ringWave(g, ix, iy, 220 * S, 70 * S, iq, col, 7, 1);
        sparks(g, ix, iy, 40, 77, iq, 220 * S, 140 * S, core, 2.6);
        for (let k = 0; k < 5; k++) lightning(g, { x: ix, y: iy }, { x: ix + Math.cos(k * 1.3 + 0.4) * 200 * S * grow, y: iy + Math.sin(k * 1.3 + 0.4) * 60 * S * grow + 10 }, 200 + k, col, 2 * S, 0.15, 1, fade);
      }
    }
  },
};

const frenzy: AbilityDef = {
  id: 'battle-frenzy', name: 'Battle Frenzy (Ríastrad)', clip: 'frenzy', duration: 3.0, tail: 0.8, lore: 'proposed',
  summary: 'The warp-spasm: hair stands, eyes ignite, muscle swells and a crimson aura roars off the body.',
  params: { color: '#ff3028', inner: '#ffb35a' },
  bodyFx: (t) => ({ glow: sstep(0.2, 0.9, t) * (1 - sstep(2.3, 3.0, t)) }),
  draw(c) {
    const { g, scale: S, t } = c; const col = c.params.color as string, inn = c.params.inner as string;
    const a = sstep(0.2, 0.9, t) * (1 - sstep(2.3, 3.0, t));
    if (a <= 0.01) return;
    const mid = c.sock('chest');
    if (c.layer === 'back') {
      glow(g, mid.x, mid.y, 190 * S, col, 0.35 * a);
      auraFlames(g, c.ground.x, c.ground.y - 6 * S, 62 * S, 12 * S, 22, t, 11, col, inn, 215 * S * (0.7 + 0.3 * a), a);
      sigil(g, c.ground.x, c.ground.y, 150 * S, 28 * S, t * 1.4, col, 0.7 * a, { rings: 3, star: [5, 2], glyphs: 10 });
      return;
    }
    motes(g, mid.x, mid.y + 10 * S, 70 * S, 110 * S, 26, 9, t, inn, 2.2, 160 * S, a);
    ringWave(g, c.ground.x, c.ground.y, 320 * S, 60 * S, sstep(1.0, 1.9, t), col, 8, 1);
    ringWave(g, c.ground.x, c.ground.y, 260 * S, 48 * S, sstep(1.1, 2.0, t), inn, 4, 1);
    const hd = c.sock('eyes');
    additive(g, () => { glow(g, hd.x, hd.y, 26 * S, '#ff2a1a', 0.7 * a); });
    sparks(g, mid.x, mid.y, 30, 5, ((t * 1.3) % 1), 200 * S, -60 * S, inn, 2.2, a);
    vignette(g, c.w, c.h, col, 0.28 * a);
  },
};
export const abilities: AbilityDef[] = [precision, gae, frenzy];
