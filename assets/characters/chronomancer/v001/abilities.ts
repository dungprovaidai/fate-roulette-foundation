// Chronomancer signature abilities (PROPOSED lore — not approved). Built on engine/studio/timewarp.ts.
import { AbilityDef } from '../../../../engine/studio/character';
import { glow, rgba } from '../../../../engine/studio/paint';
import { additive, echoes, motes, ringWave, sigil, speedLines, sparks, sstep, vignette } from '../../../../engine/studio/fxlib';
import { clockDial, clockPositions, gear, timeBubble, warpClock, WarpWindow } from '../../../../engine/studio/timewarp';
import { rng } from '../../../../engine/core/math';
import { V } from '../../../../engine/studio/math3';

const REW: WarpWindow[] = [{ mode: 'rewind', start: 0.9, dur: 1.0, rate: 1.1 }];
const ACC: WarpWindow[] = [{ mode: 'accelerate', start: 0.3, dur: 1.3, rate: 2.4 }];

const freeze: AbilityDef = {
  id: 'time-freeze', name: 'Localized Time Freeze', clip: 'freeze', duration: 3.0, tail: 0.6, lore: 'proposed',
  summary: 'A glass dome snaps shut around a point ahead: motes and sparks hang mid-air, a clock sigil ticks to a stop, colour drains.',
  params: { color: '#bfefff', core: '#ffffff', radius: 120, reach: 175 },
  draw(c) {
    const { g, scale: S, t, p } = c; const col = c.params.color as string;
    const dir = Math.cos(c.view.yaw * Math.PI / 180) >= 0 ? 1 : -1;
    const ctr = c.screen(V((c.params.reach as number) * dir, 70, 0)), gp = c.screen(V((c.params.reach as number) * dir, 0, 0));
    const r = (c.params.radius as number) * S, a = sstep(0.4, 0.9, t) * (1 - sstep(2.5, 3.0, t));
    if (c.layer === 'back') {
      const stopT = Math.min(t, 1.2);
      clockDial(g, gp.x, gp.y, r * 1.25, r * 0.25, 0.1 + stopT * 0.05, 0.3 + stopT * 0.6, col, 0.75 * a, { second: stopT * 2 });
      sigil(g, gp.x, gp.y, r * 1.45, r * 0.29, 0, col, 0.45 * a, { rings: 2, ticks: 60, glyphs: 12 });
      timeBubble(g, ctr.x, ctr.y, r, r * 1.02, p, t, col, 4);
      return;
    }
    // cold desaturation inside the dome
    if (a > 0.05) { g.save(); g.beginPath(); g.ellipse(ctr.x, ctr.y, r * 0.97, r * 0.99, 0, 0, 7); g.clip(); g.globalCompositeOperation = 'saturation'; g.fillStyle = `rgba(128,128,140,${0.8 * a})`; g.fillRect(0, 0, c.w, c.h); g.restore(); }
    // hairline cracks of stopped light near the caster's hand
    const h = c.sock('handL'); additive(g, () => { glow(g, h.x, h.y, 34 * S, col, 0.5 * a); });
    vignette(g, c.w, c.h, '#06142c', 0.3 * a);
  },
};
const rewind: AbilityDef = {
  id: 'rewind-illusion', name: 'Rewind Illusion', clip: 'rewind', duration: 2.6, tail: 0.6, lore: 'proposed',
  summary: 'Time visibly runs backwards: the caster retraces his own motion while ghost afterimages and sand flow back into him.',
  params: { color: '#7fe8ff', core: '#d8fbff' },
  warp: (t) => warpClock(t, REW),
  draw(c) {
    const { g, scale: S, t } = c; const col = c.params.color as string, core = c.params.core as string;
    const a = sstep(0.5, 1.0, t) * (1 - sstep(2.0, 2.6, t)), mid = c.sock('ringHub');
    if (a <= 0.01) return;
    if (c.layer === 'back') {
      const dir = Math.cos(c.view.yaw * Math.PI / 180) >= 0 ? 1 : -1;
      echoes(c, { n: 6, step: 0.11, dir: 1, tint: col, amt: 0.7, alpha: 0.5 * a, dx: dir * 26 * S, add: true });
      clockDial(g, mid.x, mid.y, 150 * S, 150 * S, 0.8 - t * 0.12, 0.5 - t * 1.4, col, 0.55 * a, { rot: 0 });
      const r = rng(9);
      additive(g, () => { for (let i = 0; i < 26; i++) { const ang = r() * 6.28, d = (0.2 + r() * 0.8) * 220 * S * (1 - ((t * 0.9 + r()) % 1)); const x = mid.x + Math.cos(ang) * d, y = mid.y + Math.sin(ang) * d * 0.8; glow(g, x, y, 3.5 * S, i % 3 ? col : core, 0.7 * a); g.strokeStyle = rgba(col, 0.25 * a); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * 22 * S, y + Math.sin(ang) * 22 * S * 0.8); g.stroke(); } });
      return;
    }
    additive(g, () => { for (let k = 0; k < 8; k++) { const y = mid.y - 160 * S + k * 46 * S + ((t * 140) % 46) * S; g.fillStyle = rgba(col, 0.05 * a); g.fillRect(mid.x - 240 * S, y, 480 * S, 3 * S); } });
    ringWave(g, mid.x, mid.y, 190 * S, 190 * S, 1 - sstep(0.9, 1.9, t), col, 4, a);
    vignette(g, c.w, c.h, '#06304a', 0.28 * a);
  },
};
const accel: AbilityDef = {
  id: 'temporal-acceleration', name: 'Temporal Acceleration', clip: 'accelerate', duration: 2.4, tail: 0.6, lore: 'proposed',
  summary: 'The caster steps into fast-time: his motion outruns the frame, leaving amber echoes and stretched speed-streaks while the rings spin up.',
  params: { color: '#ffb040', core: '#fff0c0' },
  warp: (t) => warpClock(t, ACC),
  draw(c) {
    const { g, scale: S, t } = c; const col = c.params.color as string, core = c.params.core as string;
    const a = sstep(0.2, 0.6, t) * (1 - sstep(1.7, 2.3, t)), mid = c.sock('ringHub');
    if (a <= 0.01) return;
    const dir = Math.cos(c.view.yaw * Math.PI / 180) >= 0 ? 1 : -1;
    if (c.layer === 'back') {
      speedLines(g, mid.x, mid.y, dir > 0 ? Math.PI : 0, 22, 300 * S, 300 * S, 3, t * 2, core, 0.5 * a);
      echoes(c, { n: 6, step: 0.07, dir: -1, tint: col, amt: 0.7, alpha: 0.55 * a, dx: -dir * 36 * S, add: true });
      gear(g, mid.x - dir * 90 * S, mid.y, 90 * S, 16, t * 9, col, 0.4 * a); gear(g, mid.x + dir * 60 * S, mid.y - 30 * S, 52 * S, 12, -t * 14, core, 0.35 * a);
      return;
    }
    sparks(g, mid.x, mid.y, 30, 4, (t * 1.5) % 1, 240 * S, 0, core, 2, a);
    additive(g, () => glow(g, mid.x, mid.y, 120 * S, col, 0.22 * a));
    vignette(g, c.w, c.h, '#3a1c00', 0.28 * a);
    void motes;
  },
};
export const abilities: AbilityDef[] = [freeze, rewind, accel];
