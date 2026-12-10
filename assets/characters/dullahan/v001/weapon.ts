// "Hearse-Toll" — the Dullahan's cursed glaive. Black-iron haft, a sickle-curved blade whose spine is a row of spine-vertebra
// teeth, grave-bell charms on three chains, and a cold ghost-fire edge that brightens with `glow`.
import { V, add, mul, norm, sub, proj } from '../../../../engine/studio/math3';
import { M, glow, rgba, solid, ribbon } from '../../../../engine/studio/paint';
import { BuildCtx, WeaponSpec } from '../../../../engine/studio/character';
import { weaponPt, shaft, blade } from '../../../../engine/studio/weaponkit';
import { trailChain } from '../../../../engine/studio/body';
import { flame, additive } from '../../../../engine/studio/fxlib';

export const HEARSE_TOLL: WeaponSpec = { id: 'hearse-toll', name: 'Hearse-Toll', gripS: 96, span: 62, length: 232 };
const haft = M('#20222c', { light: '#6a7690', shadow: '#0a0b12', outline: '#050509' });
const steel = M('#4a5468', { light: '#d6e8ff', shadow: '#12161f', outline: '#06070c', rim: '#7ff0ff' });
const bone = M('#cfc8b4', { shadow: '#6e6a62', outline: '#2a2824' });
const brass = M('#8a7a4a', { light: '#e8d890', shadow: '#3a2e18', outline: '#1a1408' });

export function drawGlaive(c: BuildCtx, glowK = 0, bias = 0) {
  const { sc, rc, sol } = c;
  const W = HEARSE_TOLL, L = W.length;
  const P = (s: number, y = 0, z = 0) => weaponPt(sol, W, s, y, z);
  shaft(sc, rc, sol, W, 0, L - 70, 2.6, 2.4, haft, {
    bias, lw: 1.3,
    after: () => {
      const g = rc.g;
      for (const s of [30, 58, 118, 150, L - 84]) { const a = proj(P(s, 0, -3.2), rc.view), b = proj(P(s + 5, 0, 3.2), rc.view); g.strokeStyle = rgba(brass.base, 0.95); g.lineWidth = Math.max(1.6, rc.view.s * 1.7); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
      g.strokeStyle = rgba('#6ff3d8', 0.35 + 0.4 * glowK); g.lineWidth = 1; g.beginPath();
      for (let k = 0; k <= 24; k++) { const p = proj(P(66 + k * 3.2, Math.sin(k) * 0.9, 0), rc.view); k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
      g.stroke();
    },
  });
  solid(sc, rc, [P(-4), P(8, 3, 0), P(8, -3, 0), P(8, 0, 3), P(8, 0, -3), P(-12)], brass, { bias: bias + 0.1, round: 2 });
  // socket + curved blade: profile hugs a crescent, offset along weapon's local y (blade curves "up")
  const pts: ReturnType<typeof P>[] = [];
  const prof: [number, number, number][] = [[L - 72, 3, 0], [L - 60, 11, 1.5], [L - 40, 17, 6], [L - 20, 15, 13], [L - 4, 7, 19], [L + 6, 0, 22]];
  for (const [s, w, off] of prof) for (const yy of [-1.4, 1.4]) { pts.push(P(s, off + 0, w * 0.0 + yy)); pts.push(P(s, off - w * 0.9, yy)); }
  solid(sc, rc, pts, steel, {
    bias: bias + 0.3, sharp: true, lw: 1.4,
    after: (bb) => {
      const g = rc.g; const e = proj(P(L - 8, 20, 0), rc.view);
      additive(g, () => glow(g, e.x, e.y, 34 * rc.view.s * (0.6 + glowK), '#4cf0d0', 0.18 + 0.5 * glowK));
      g.strokeStyle = rgba('#9ffbe8', 0.55 + 0.4 * glowK); g.lineWidth = Math.max(1, rc.view.s); g.beginPath();
      prof.forEach(([s, , off], i) => { const p = proj(P(s, off, 0), rc.view); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }); g.stroke(); void bb;
    },
  });
  // vertebra teeth along the spine
  for (let i = 0; i < 6; i++) { const s = L - 62 + i * 9; solid(sc, rc, [P(s, -2, 0), P(s + 3, -2, 0), P(s + 1.5, -9 - i * 0.6, 0.0), P(s + 1.5, -5, 3), P(s + 1.5, -5, -3)], bone, { bias: bias + 0.28, sharp: true, lw: 0.9 }); }
  // grave-bell charms on chains
  for (let k = 0; k < 3; k++) {
    const root = (ev: any) => weaponPt(ev.sol, W, L - 70 + k * 4, 0, (k - 1) * 3);
    const ch = trailChain(c, root, 4, 8 + k * 2, { lag: 0.04, sway: 0.9, phase: k * 2, drag: 1.4 });
    ribbon(sc, rc, ch, [0.9, 0.9, 0.9, 0.9, 0.9], steel, { bias: bias + 0.02, lw: 0.8 });
    const e = ch[ch.length - 1];
    solid(sc, rc, [e, add(e, V(0, -5, 2.5)), add(e, V(0, -5, -2.5)), add(e, V(2.5, -5, 0)), add(e, V(-2.5, -5, 0))], brass, { bias: bias + 0.04, round: 2 });
  }
  void flame; void norm; void mul;
}
