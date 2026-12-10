// Reusable TIME-DISTORTION module: clip-time remapping (freeze / rewind / accelerate), echo trails, clock dials,
// gears and a localized time bubble. All pure functions of (t, seed) so they stay frame-deterministic.
import { G, glow, rgba, mix } from './paint';
import { P2 } from './math3';
import { rng, noise1 } from '../core/math';
import { additive, sstep } from './fxlib';

export type WarpMode = 'freeze' | 'rewind' | 'accelerate';
export interface WarpWindow { mode: WarpMode; start: number; dur: number; rate?: number; ramp?: number }
/** instantaneous clip-time rate at ability time t */
export function warpRate(t: number, w: WarpWindow): number {
  const ramp = w.ramp ?? 0.12;
  const inside = sstep(w.start, w.start + ramp, t) * (1 - sstep(w.start + w.dur - ramp, w.start + w.dur, t));
  const target = w.mode === 'freeze' ? 0.02 : w.mode === 'rewind' ? -(w.rate ?? 1.4) : w.rate ?? 2.4;
  return 1 + (target - 1) * inside;
}
/** ability time -> clip time (numerically integrated, deterministic). Never goes below `floor`. */
export function warpClock(t: number, windows: WarpWindow[], floor = 0): number {
  const steps = Math.max(1, Math.ceil(t * 180)), dt = t / steps;
  let c = 0;
  for (let i = 0; i < steps; i++) {
    const tt = (i + 0.5) * dt;
    let r = 1;
    for (const w of windows) r *= warpRate(tt, w);
    c += r * dt;
    if (c < floor) c = floor;
  }
  return c;
}
export const isInWindow = (t: number, w: WarpWindow) => t >= w.start && t <= w.start + w.dur;

export function gear(g: G, cx: number, cy: number, r: number, teeth: number, rot: number, color: string, alpha = 1, inner = 0.62) {
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2, a1 = ((i + 0.5) / teeth) * Math.PI * 2, da = Math.PI / teeth * 0.42;
    g.lineTo(Math.cos(a0 - da) * r * 0.86, Math.sin(a0 - da) * r * 0.86); g.lineTo(Math.cos(a0 - da * 0.6) * r, Math.sin(a0 - da * 0.6) * r);
    g.lineTo(Math.cos(a0 + da * 0.6) * r, Math.sin(a0 + da * 0.6) * r); g.lineTo(Math.cos(a0 + da) * r * 0.86, Math.sin(a0 + da) * r * 0.86);
    void a1;
  }
  g.closePath(); g.moveTo(r * inner, 0); g.arc(0, 0, r * inner, 0, Math.PI * 2, true);
  g.fillStyle = rgba(color, alpha * 0.35); g.fill('evenodd'); g.strokeStyle = rgba(color, alpha); g.lineWidth = Math.max(1, r * 0.04); g.lineJoin = 'round'; g.stroke();
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * inner, Math.sin(a) * r * inner); g.stroke(); }
  g.restore();
}
/** antique clock dial (Roman-style tick marks) with hands. hours/minutes in turns (0..1). */
export function clockDial(g: G, cx: number, cy: number, rx: number, ry: number, hour: number, minute: number, color: string, alpha = 1, o: { rot?: number; second?: number } = {}) {
  additive(g, () => {
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.rotate(o.rot ?? 0);
    g.strokeStyle = rgba(color, alpha); g.fillStyle = rgba(color, alpha); g.lineCap = 'round';
    g.lineWidth = rx * 0.025; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.stroke();
    g.lineWidth = rx * 0.01; g.beginPath(); g.arc(0, 0, rx * 0.86, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2 - Math.PI / 2, big = i % 5 === 0; g.lineWidth = rx * (big ? 0.03 : 0.01); g.beginPath(); g.moveTo(Math.cos(a) * rx * (big ? 0.74 : 0.8), Math.sin(a) * rx * (big ? 0.74 : 0.8)); g.lineTo(Math.cos(a) * rx * 0.86, Math.sin(a) * rx * 0.86); g.stroke(); }
    const hand = (turn: number, l: number, w: number) => { const a = turn * Math.PI * 2 - Math.PI / 2; g.lineWidth = rx * w; g.beginPath(); g.moveTo(-Math.cos(a) * rx * 0.1, -Math.sin(a) * rx * 0.1); g.lineTo(Math.cos(a) * rx * l, Math.sin(a) * rx * l); g.stroke(); g.beginPath(); g.arc(Math.cos(a) * rx * l * 0.72, Math.sin(a) * rx * l * 0.72, rx * w * 1.4, 0, Math.PI * 2); g.stroke(); };
    hand(hour, 0.45, 0.03); hand(minute, 0.72, 0.02);
    if (o.second !== undefined) { g.strokeStyle = rgba('#ffffff', alpha * 0.8); hand(o.second, 0.8, 0.008); }
    g.beginPath(); g.arc(0, 0, rx * 0.04, 0, Math.PI * 2); g.fill();
    g.restore();
  });
}
/** a localized time-stop dome: glassy rim, refraction ripples, frozen suspended motes with stopped-motion streaks, hairline cracks. */
export function timeBubble(g: G, cx: number, cy: number, rx: number, ry: number, p: number, t: number, color: string, seed = 3, o: { alpha?: number; frozen?: boolean } = {}) {
  const a = (o.alpha ?? 1) * sstep(0, 0.12, p) * (1 - sstep(0.88, 1, p));
  if (a <= 0.01) return;
  const grow = 0.35 + 0.65 * sstep(0, 0.2, p);
  const RX = rx * grow, RY = ry * grow;
  g.save();
  const gr = g.createRadialGradient(cx - RX * 0.25, cy - RY * 0.3, RX * 0.1, cx, cy, RX);
  gr.addColorStop(0, rgba(color, 0.0)); gr.addColorStop(0.72, rgba(color, 0.07 * a)); gr.addColorStop(0.93, rgba(color, 0.3 * a)); gr.addColorStop(1, rgba(mix(color, '#ffffff', 0.6), 0.65 * a));
  g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, RX, RY, 0, 0, Math.PI * 2); g.fill();
  additive(g, () => {
    g.strokeStyle = rgba(mix(color, '#ffffff', 0.55), 0.8 * a); g.lineWidth = 2.2; g.beginPath(); g.ellipse(cx, cy, RX, RY, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = rgba('#ffffff', 0.7 * a); g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.ellipse(cx, cy, RX * 0.93, RY * 0.93, 0, Math.PI * 1.08, Math.PI * 1.34); g.stroke();
    // ripples inside the dome (time is slow here)
    for (let i = 0; i < 3; i++) { const q = (t * 0.25 + i / 3) % 1; g.strokeStyle = rgba(color, (1 - q) * 0.35 * a); g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx, cy, RX * q, RY * q, 0, 0, Math.PI * 2); g.stroke(); }
    // frozen motes + stopped streaks
    const r = rng(seed);
    for (let i = 0; i < 46; i++) {
      const ang = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.94, x = cx + Math.cos(ang) * RX * d, y = cy + Math.sin(ang) * RY * d - RY * 0.05;
      const dj = noise1(t * 0.6 + i, seed) * 1.4;
      glow(g, x + dj, y, 2 + r() * 3, i % 4 ? color : '#ffffff', 0.7 * a);
      if (i % 3 === 0) { g.strokeStyle = rgba('#ffffff', 0.35 * a); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 14 * r()); g.lineTo(x, y + 2); g.stroke(); }
    }
    // hairline cracks radiating from the rim
    for (let i = 0; i < 9; i++) {
      const ang = r() * Math.PI * 2; let x = cx + Math.cos(ang) * RX, y = cy + Math.sin(ang) * RY; g.strokeStyle = rgba('#ffffff', 0.45 * a); g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x -= Math.cos(ang) * RX * 0.07 + (r() - 0.5) * 10; y -= Math.sin(ang) * RY * 0.07 + (r() - 0.5) * 10; g.lineTo(x, y); }
      g.stroke();
    }
  });
  g.restore();
}
export const clockPositions = (p: number, mode: WarpMode) => {
  const dir = mode === 'rewind' ? -1 : 1, spd = mode === 'accelerate' ? 6 : mode === 'rewind' ? 4 : 0.2;
  return { hour: 0.1 + dir * p * spd / 12, minute: 0.35 + dir * p * spd };
};
export type { P2 };
