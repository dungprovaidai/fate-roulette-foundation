// Dullahan signature abilities (PROPOSED lore — not approved).
import { AbilityDef, FxCtx } from '../../../../engine/studio/character';
import { glow, rgba } from '../../../../engine/studio/paint';
import { additive, auraFlames, echoes, flame, lightning, motes, ringWave, sigil, speedLines, sstep, vignette, sparks } from '../../../../engine/studio/fxlib';
import { rng, noise1 } from '../../../../engine/core/math';

const G1 = '#38e8c8', G2 = '#bafff0';
const fwd = (c: FxCtx) => { const a = c.view.yaw * Math.PI / 180; const x = Math.cos(a), d = Math.sin(a); return { x: x >= 0 ? 1 : -1, ax: Math.atan2(-0.0, x >= 0 ? 1 : -1), mag: Math.abs(x), d }; };

const charge: AbilityDef = {
  id: 'spectral-charge', name: 'Spectral Charge', clip: 'mount_charge', duration: 2.2, tail: 0.6, lore: 'proposed',
  summary: 'Mournmare rears, then blurs forward: ghost-fire wake, trailing riders and a hoofprint shockwave.',
  params: { color: G1, core: G2, echoes: 5 },
  draw(c) {
    const { g, scale: S, t } = c; const col = c.params.color as string, core = c.params.core as string;
    const run = sstep(0.55, 1.0, t) * (1 - sstep(2.1, 2.7, t));
    const f = fwd(c), dirx = f.x;
    if (c.layer === 'back') {
      if (run > 0.01) {
        speedLines(g, c.ground.x - dirx * 100 * S, c.ground.y - 120 * S, dirx > 0 ? Math.PI : 0, 26, 260 * S, 260 * S, 2, t, core, 0.55 * run);
        echoes(c, { n: Number(c.params.echoes), step: 0.045, dir: -1, tint: col, amt: 0.7, alpha: 0.5 * run, dx: -dirx * 40 * S * f.mag, add: true });
        for (let k = 0; k < 10; k++) flame(g, c.ground.x - dirx * (60 + k * 24) * S, c.ground.y - 4 * S, dirx > 0 ? Math.PI + 0.1 : -0.1, (110 + 40 * noise1(k, 3)) * S, 12 * S, t * 1.4, 20 + k, '#0f8d78', core, 0.7 * run);
      }
      sigil(g, c.ground.x, c.ground.y, 150 * S, 26 * S, t * 0.7, col, 0.6 * sstep(0, 0.4, t) * (1 - sstep(1.9, 2.5, t)), { rings: 3, star: [8, 3], glyphs: 12 });
      return;
    }
    const q = sstep(0.55, 1.1, t);
    ringWave(g, c.ground.x, c.ground.y, 360 * S, 70 * S, sstep(0.55, 1.3, t), col, 7, 1);
    sparks(g, c.ground.x, c.ground.y, 36, 8, sstep(0.55, 2.0, t), 260 * S, 100 * S, core, 2.4);
    glow(g, c.sock('horseEyes').x, c.sock('horseEyes').y, 40 * S, '#ffb04a', 0.35 * q);
    vignette(g, c.w, c.h, '#021a18', 0.35 * run);
  },
};

const gaze: AbilityDef = {
  id: 'cursed-gaze', name: 'Cursed Gaze', clip: 'gaze', duration: 2.6, tail: 0.6, lore: 'proposed',
  summary: 'The raised head locks eyes: a sickly cone of light, a rune-brand drawn on the target point, the world drains of colour.',
  params: { color: '#7dffa0', core: '#e8fff0', range: 560 },
  draw(c) {
    const { g, scale: S, t } = c; const col = c.params.color as string, core = c.params.core as string, range = (c.params.range as number) * S;
    const a = sstep(0.8, 1.15, t) * (1 - sstep(2.1, 2.6, t));
    if (a <= 0.01) return;
    const f = fwd(c), dx = f.x;
    const e = c.sock('headEyes');
    const ex = e.x + dx * 8 * S, ey = e.y;
    if (c.layer === 'back') {
      glow(g, ex, ey, 150 * S, col, 0.18 * a);
      return;
    }
    const len = range * sstep(0.8, 1.3, t), tx = ex + dx * len, ty = c.ground.y - 70 * S, spread = 95 * S;
    additive(g, () => {
      const gr = g.createLinearGradient(ex, ey, tx, ty); gr.addColorStop(0, rgba(core, 0.85 * a)); gr.addColorStop(0.35, rgba(col, 0.36 * a)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(ex, ey - 4 * S); g.lineTo(tx, ty - spread); g.lineTo(tx, ty + spread); g.lineTo(ex, ey + 4 * S); g.closePath(); g.fill();
      for (let k = 0; k < 7; k++) { const off = (k - 3) / 3, w = noise1(t * 3 + k, 4) * 0.4; const gr2 = g.createLinearGradient(ex, ey, tx, ty); gr2.addColorStop(0, rgba(core, 0.5 * a)); gr2.addColorStop(1, rgba(col, 0)); g.strokeStyle = gr2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ex, ey); g.lineTo(tx, ty + (off + w * 0.3) * spread); g.stroke(); }
      glow(g, ex, ey, 34 * S, core, 0.8 * a);
    });
    motes(g, (ex + tx) / 2, (ey + ty) / 2, len * 0.45, spread * 0.5, 30, 6, t, core, 2, 40 * S, a);
    // target brand
    const bq = sstep(1.2, 1.9, t);
    sigil(g, tx, ty, 82 * S * bq, 82 * S * bq, -t * 0.8, col, 0.9 * a, { rings: 2, ticks: 36, star: [5, 2], glyphs: 8 });
    additive(g, () => { g.strokeStyle = rgba(core, 0.9 * a * bq); g.lineWidth = 3; g.beginPath(); g.moveTo(tx - 22 * S, ty - 8 * S); g.lineTo(tx + 22 * S, ty - 8 * S); g.moveTo(tx, ty - 30 * S); g.lineTo(tx, ty + 24 * S); g.stroke(); glow(g, tx, ty, 50 * S * bq, col, 0.5 * a); });
    vignette(g, c.w, c.h, '#041a0e', 0.5 * a);
  },
};

const cavalry: AbilityDef = {
  id: 'ghost-cavalry', name: 'Ghost Cavalry Summoning', clip: 'summon', duration: 3.2, tail: 0.8, lore: 'proposed',
  summary: 'A grave-rift tears open behind him; a spectral troop of riders thunders out of it and across the field.',
  params: { color: G1, core: G2, riders: 6 },
  draw(c) {
    const { g, scale: S, t } = c; const col = c.params.color as string, core = c.params.core as string, n = Number(c.params.riders);
    const f = fwd(c), dx = f.x;
    const rx = c.ground.x - dx * 250 * S, ry = c.ground.y - 130 * S;
    const open = sstep(0.4, 1.1, t) * (1 - sstep(2.6, 3.3, t));
    if (c.layer === 'back') {
      if (open > 0.01) {
        const r = rng(4);
        additive(g, () => {
          g.beginPath(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * 6.283, j = 1 + 0.18 * noise1(i * 1.7 + t * 2, 2) + (i % 2 ? 0.07 : 0); const x = rx + Math.cos(a) * 54 * S * open * j, y = ry + Math.sin(a) * 150 * S * open * j; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath();
          const gr = g.createRadialGradient(rx, ry, 0, rx, ry, 150 * S); gr.addColorStop(0, rgba(core, 0.95)); gr.addColorStop(0.4, rgba(col, 0.6)); gr.addColorStop(1, rgba('#02221c', 0.2)); g.fillStyle = gr; g.fill(); g.strokeStyle = rgba(core, 0.9); g.lineWidth = 2.5; g.stroke();
          for (let k = 0; k < 6; k++) lightning(g, { x: rx, y: ry + (r() - 0.5) * 220 * S * open }, { x: rx + dx * (30 + r() * 60) * S, y: ry + (r() - 0.5) * 260 * S * open }, 5 + k, col, 1.6, 0.2, 0, 0.6 * open);
        });
        auraFlames(g, rx, ry + 150 * S * open, 40 * S, 8 * S, 8, t, 3, col, core, 90 * S, open * 0.8);
      }
      // the cavalry
      for (let i = 0; i < n; i++) {
        const start = 0.8 + i * 0.2, q = (t - start) / 1.7;
        if (q <= 0 || q >= 1) continue;
        const row = i % 3, px = rx + dx * (40 + q * 800 * S / S) * S * (1 - (i % 2) * 0.08), a = Math.sin(q * Math.PI) ** 0.6;
        const cv = c.copy({ clip: 'mount_gallop', dt: i * 0.17, dx: px - c.ground.x, dy: (row - 1) * 16 * S - 30 * S + 6 * S, scale: 0.78 + row * 0.07, tint: '#2fe0c0', tintAmt: 0.62, weapon: true });
        g.save(); g.globalAlpha = 0.65 * a; g.drawImage(cv, 0, 0); g.restore();
        sparks(g, px, c.ground.y - 10 * S, 8, 9 + i, ((q * 3) % 1), 60 * S, 20 * S, core, 1.8, a);
      }
      return;
    }
    sigil(g, c.ground.x, c.ground.y, 170 * S, 30 * S, t * 0.5, col, 0.55 * open, { rings: 3, ticks: 60, star: [9, 4], glyphs: 14 });
    motes(g, rx, ry, 80 * S, 140 * S, 24, 12, t, core, 2.2, 90 * S, open);
    vignette(g, c.w, c.h, '#021a18', 0.3 * open);
  },
};
export const abilities: AbilityDef[] = [charge, gaze, cavalry];
void flame;
