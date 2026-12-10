// "Hourwarden" — the Chronomancer's staff: brass-bound ebony shaft crowned by a toothed gear-ring that holds a tiny
// working clock face and an amber sand-core; an hourglass pendant swings below the crown on a chain.
import { V, add, proj, mul } from '../../../../engine/studio/math3';
import { M, glow, rgba, solid, ribbon } from '../../../../engine/studio/paint';
import { BuildCtx, WeaponSpec } from '../../../../engine/studio/character';
import { weaponPt, shaft } from '../../../../engine/studio/weaponkit';
import { trailChain } from '../../../../engine/studio/body';
import { gear } from '../../../../engine/studio/timewarp';
import { additive } from '../../../../engine/studio/fxlib';

export const HOURWARDEN: WeaponSpec = { id: 'hourwarden', name: 'Hourwarden', gripS: 112, span: 0, length: 214 };
const ebony = M('#2a1d2e', { light: '#7a5a7c', shadow: '#0c0812', outline: '#05030a' });
const brass = M('#c89a46', { light: '#fff0b0', shadow: '#6a4418', outline: '#2a1a08' });
export function drawHourwarden(c: BuildCtx, glowK = 0, bias = 0, amber = '#ffc864') {
  const { sc, rc, sol } = c;
  const W = HOURWARDEN, L = W.length, P = (s: number, y = 0, z = 0) => weaponPt(sol, W, s, y, z);
  shaft(sc, rc, sol, W, 0, L - 20, 2.6, 2.3, ebony, {
    bias, lw: 1.2,
    after: () => { const g = rc.g; for (const s of [20, 60, 106, 130, L - 40]) { const a = proj(P(s, 0, -3.4), rc.view), b = proj(P(s + 4, 0, 3.4), rc.view); g.strokeStyle = rgba(brass.base, 1); g.lineWidth = Math.max(1.6, rc.view.s * 1.8); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } },
  });
  solid(sc, rc, [P(-3), P(6, 3, 0), P(6, -3, 0), P(6, 0, 3), P(6, 0, -3), P(-10)], brass, { bias: bias + 0.1, round: 2 });
  // crown: gear ring in the weapon's x/y plane (faces the viewer when the staff points sideways)
  const cc = P(L + 14, 0, 0), cp = proj(cc, rc.view), R = 17;
  const ringPts = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 6.283; return P(L + 14 + Math.cos(a) * R, Math.sin(a) * R, 0); });
  const rp = ringPts.map((p) => proj(p, rc.view));
  sc.add(proj(cc, rc.view).d + bias + 0.4, () => {
    const g = rc.g, s = rc.view.s;
    const ex = proj(P(L + 14 + R, 0, 0), rc.view), ey = proj(P(L + 14, R, 0), rc.view);
    const ux = (ex.x - cp.x), uy = (ex.y - cp.y), vx = (ey.x - cp.x), vy = (ey.y - cp.y);
    g.save(); g.transform(ux / R, uy / R, vx / R, vy / R, cp.x, cp.y);
    gear(g, 0, 0, R * 1.0, 14, c.time * 0.5, brass.base, 1);
    g.fillStyle = 'rgba(6,8,24,0.85)'; g.beginPath(); g.arc(0, 0, R * 0.58, 0, 7); g.fill();
    g.strokeStyle = brass.light; g.lineWidth = 0.7; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.46, Math.sin(a) * R * 0.46); g.lineTo(Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55); g.stroke(); }
    g.lineWidth = 1.2; g.strokeStyle = amber; for (const [a, l] of [[c.time * 0.8 * (1 + glowK * 6), 0.42], [c.time * 0.07, 0.3]]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R * l, Math.sin(a) * R * l); g.stroke(); }
    g.restore();
    additive(g, () => glow(g, cp.x, cp.y, (24 + 20 * glowK) * s, amber, 0.35 + 0.4 * glowK));
  });
  void rp;
  // hourglass pendant
  const ch = trailChain(c, (ev) => weaponPt(ev.sol, W, L - 6), 3, 7, { lag: 0.05, sway: 0.7 });
  ribbon(sc, rc, ch, [0.8, 0.8, 0.8, 0.8], brass, { bias: bias + 0.02, lw: 0.8 });
  const e = ch[ch.length - 1];
  solid(sc, rc, [add(e, V(0, 0, 0)), add(e, V(-3.5, -5, 0)), add(e, V(3.5, -5, 0)), add(e, V(0, -5, 3.5)), add(e, V(0, -5, -3.5)), add(e, V(0, -10, 0)), add(e, V(-3.5, -10, 0)), add(e, V(3.5, -10, 0))], M('#e8d6a0', { shadow: '#8a6a30', outline: '#3a2410' }), { bias: bias + 0.03, round: 1.5, lw: 1 });
  void mul;
}
