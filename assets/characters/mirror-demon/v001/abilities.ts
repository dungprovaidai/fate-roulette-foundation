// Mirror Demon signature abilities (PROPOSED lore — not approved). Built on engine/studio/reflect.ts.
import { AbilityDef } from '../../../../engine/studio/character';
import { glow, rgba } from '../../../../engine/studio/paint';
import { additive, ringWave, sparks, sstep, vignette } from '../../../../engine/studio/fxlib';
import { fragment, mirrorClone, mirrorCage, pane } from '../../../../engine/studio/reflect';
import { V } from '../../../../engine/studio/math3';

const C1 = '#9fe9ff';
const cloning: AbilityDef = {
  id: 'reflection-cloning', name: 'Reflection Cloning', clip: 'clone', duration: 2.4, tail: 0.6, lore: 'proposed',
  summary: 'Two glass planes rise either side; reflections step out of them as time-lagged clones that mimic, then diverge.',
  params: { color: C1, clones: 2, spacing: 190 },
  draw(c) {
    const { g, scale: S, t } = c; const sp = (c.params.spacing as number) * S;
    const a = sstep(0.3, 0.9, t) * (1 - sstep(2.0, 2.6, t));
    if (a <= 0.01) return;
    const gx = c.ground.x, gy = c.ground.y;
    for (const sd of [-1, 1]) {
      const ax = gx + sd * sp * 0.55;
      if (c.layer === 'back') {
        const h = 250 * S * sstep(0.3, 0.8, t);
        pane(g, [{ x: ax - 8 * S, y: gy }, { x: ax + 8 * S, y: gy - 6 * S }, { x: ax + 8 * S, y: gy - h }, { x: ax - 8 * S, y: gy - h - 6 * S }], t, sd + 3, c.params.color as string, 0.75 * a);
        mirrorClone(c, ax, { dt: -0.18 * sd - 0.12, alpha: 0.7 * a, dx: sd * 8 * S, tint: '#8fd8ff' });
        mirrorClone(c, ax, { dt: 0.22, alpha: 0.35 * a, dx: sd * 90 * S, tint: '#b79bff', amt: 0.5, scale: 0.92 });
      } else {
        ringWave(g, ax, gy, 90 * S, 16 * S, sstep(0.3, 1.1, t), c.params.color as string, 4, a);
        sparks(g, ax, gy - 120 * S, 16, 12 + sd, sstep(0.5, 1.6, t), 90 * S, 30 * S, '#ffffff', 2, a);
      }
    }
  },
};
const prison: AbilityDef = {
  id: 'mirror-imprisonment', name: 'Mirror Imprisonment', clip: 'imprison', duration: 2.6, tail: 0.6, lore: 'proposed',
  summary: 'Hexagonal mirror panes fly in around a target point and lock; endless reflections hum inside the cage.',
  params: { color: C1, radius: 70, height: 210, reach: 210 },
  draw(c) {
    const { g, scale: S, t } = c; const p = c.p;
    const reach = c.params.reach as number;
    const dir = Math.cos(c.view.yaw * Math.PI / 180) >= 0 ? 1 : -1;
    const at = V(reach * dir, 0, 0);
    if (c.layer === 'back') { mirrorCage(c, at, c.params.radius as number, c.params.height as number, 6, p, t, c.params.color as string); return; }
    const h = c.sock('handR'), a = sstep(0.3, 0.7, t) * (1 - sstep(2.0, 2.5, t));
    additive(g, () => { const tgt = c.screen(V(reach * dir, 80, 0)); g.strokeStyle = rgba(c.params.color as string, 0.5 * a); g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(h.x, h.y); g.lineTo(tgt.x, tgt.y); g.stroke(); g.setLineDash([]); glow(g, h.x, h.y, 30 * S, c.params.color as string, 0.6 * a); });
    vignette(g, c.w, c.h, '#0a1030', 0.3 * a);
  },
};
const frag: AbilityDef = {
  id: 'body-fragmentation', name: 'Body Fragmentation', clip: 'fragment', duration: 2.8, tail: 0.5, lore: 'proposed',
  summary: 'The demon bursts into glass shards — untouchable — then reassembles somewhere else in the same breath.',
  params: { color: C1, spread: 1 },
  hideBody: (p) => p > 0.125 && p < 0.84,
  draw(c) {
    const { g, scale: S, t } = c;
    if (c.layer === 'back') return;
    const amt = sstep(0.35, 1.05, t) * (1 - sstep(1.75, 2.35, t));
    if (t < 0.34 || t > 2.36) return;
    const cv = c.copy({});
    const box = { x: c.ground.x - 150 * S, y: c.ground.y - 245 * S, w: 300 * S, h: 255 * S };
    fragment(g, cv, box, amt * (c.params.spread as number) * 1.3, 17, { cols: 8, rows: 12, edge: '#e6fbff', gravity: 0.5, tint: '#7ad8ff', tintAmt: 0.22 });
    additive(g, () => { glow(g, c.ground.x, c.ground.y - 110 * S, 120 * S * amt, c.params.color as string, 0.25 * amt); });
    ringWave(g, c.ground.x, c.ground.y - 100 * S, 260 * S, 120 * S, sstep(0.4, 1.2, t), c.params.color as string, 5, 1);
  },
};
export const abilities: AbilityDef[] = [cloning, prison, frag];
