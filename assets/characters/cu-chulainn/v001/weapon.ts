// Gáe Bolg — original design: lacquered ash shaft with bone-white cord bindings, a leaf-shaped umber-steel head and a
// collar of seven backswept thorn barbs (seven = this series' sacred number for the hero). Ember-red veins pulse with `glow`.
import { V3, V, add, mul, norm, sub, proj, Frame } from '../../../../engine/studio/math3';
import { M, RC, Scene, glow, rgba, solid, ribbon, mix } from '../../../../engine/studio/paint';
import { Sol } from '../../../../engine/studio/humanoid';
import { BuildCtx, WeaponSpec } from '../../../../engine/studio/character';
import { weaponPt, shaft, blade } from '../../../../engine/studio/weaponkit';
import { trailChain } from '../../../../engine/studio/body';

export const GAE_BOLG: WeaponSpec = { id: 'gae-bolg', name: 'Gáe Bolg', gripS: 100, span: 58, length: 222 };
const wood = M('#5a1f1a', { light: '#a3483a', shadow: '#2a0b16', outline: '#1d0710' });
const bone = M('#e8dcc0', { shadow: '#a08a7a', outline: '#4a3028' });
const steel = M('#6c5560', { light: '#e7c7bd', shadow: '#2c1a2e', outline: '#1b0c1c', rim: '#ff5a4a' });
const bronze = M('#b4772c', { light: '#ffd98a', shadow: '#5a2d1a', outline: '#2a120c' });
const cord = M('#b8202f', { light: '#ff6a68', shadow: '#4a0a1c', outline: '#26060f' });

/** draw Gáe Bolg in whichever state the solver placed it (hand-held or on the back) */
export function drawGaeBolg(c: BuildCtx, glowK: number, bias = 0) {
  const { sc, rc, sol } = c;
  const W = GAE_BOLG, L = W.length;
  const P = (s: number, y = 0, z = 0) => weaponPt(sol, W, s, y, z);
  const hot = Math.min(1, 0.35 + glowK);
  // shaft with cord bindings and butt ferrule
  shaft(sc, rc, sol, W, 0, L - 46, 2.5, 2.2, wood, {
    bias, lw: 1.3,
    after: () => {
      const g = rc.g;
      for (const [s0, s1] of [[W.gripS - 14, W.gripS + 14], [W.span + W.gripS - 12, W.span + W.gripS + 12], [L - 70, L - 54]] as [number, number][]) {
        for (let k = 0; k <= 6; k++) {
          const s = s0 + ((s1 - s0) * k) / 6, a = proj(P(s, 0, -2.8), rc.view), b = proj(P(s + 3, 0, 2.8), rc.view);
          g.strokeStyle = k % 2 ? rgba(bone.base, 0.95) : rgba(cord.base, 0.95); g.lineWidth = Math.max(1.4, rc.view.s * 1.4); g.lineCap = 'round';
          g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
        }
      }
      // etched knot lines
      g.strokeStyle = rgba(mix('#ff7a5a', '#ffd0a0', 0.3), 0.35 + 0.5 * hot); g.lineWidth = Math.max(1, rc.view.s * 0.8);
      g.beginPath();
      for (let k = 0; k <= 30; k++) { const s = 22 + k * 4.2, p = proj(P(s, Math.sin(k * 0.9) * 1.0, 0), rc.view); k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
      g.stroke();
    },
  });
  // butt cap
  solid(sc, rc, [P(-3), P(6, 2.8, 0), P(6, -2.8, 0), P(6, 0, 2.8), P(6, 0, -2.8), P(-9)], bronze, { bias: bias + 0.1, round: 2 });
  // socket collar
  solid(sc, rc, [P(L - 52, 3.4, 0), P(L - 52, -3.4, 0), P(L - 52, 0, 3.4), P(L - 52, 0, -3.4), P(L - 44, 4.4, 0), P(L - 44, -4.4, 0), P(L - 44, 0, 4.4), P(L - 44, 0, -4.4)], bronze, { bias: bias + 0.2, round: 2 });
  // leaf blade
  blade(sc, rc, sol, W, [[L - 46, 0.5], [L - 42, 4.6], [L - 30, 8.4], [L - 16, 7.2], [L - 5, 3.2], [L, 0]], 1.5, steel, {
    bias: bias + 0.3, lw: 1.4,
    after: () => {
      const g = rc.g;
      const a = proj(P(L - 44), rc.view), b = proj(P(L - 3), rc.view);
      g.strokeStyle = rgba('#ff5a3a', 0.55 + 0.4 * hot); g.lineWidth = Math.max(1, rc.view.s * 1.1); g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      glow(g, b.x, b.y, 10 * rc.view.s + 3, '#ff3a2a', 0.18 + 0.4 * glowK);
    },
  });
  // seven backswept barbs around the socket
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3, cy = Math.cos(a), cz = Math.sin(a);
    const base = P(L - 47, cy * 3.4, cz * 3.4), mid = P(L - 55, cy * 8.5, cz * 8.5), tip = P(L - 70, cy * 14, cz * 14);
    solid(sc, rc, [base, mid, tip, P(L - 50, cy * 4.8, cz * 4.8)], steel, { bias: bias + 0.15, sharp: true, lw: 1.1 });
  }
  // red horse-hair tassel streaming with the motion
  const root = (ev: any) => weaponPt(ev.sol, W, L - 52);
  const chain = trailChain(c, root, 5, 9, { lag: 0.035, sway: 0.6, drag: 1.2 });
  ribbon(sc, rc, chain, [3.4, 3.6, 3.2, 2.4, 1.5, 0.6], cord, { bias: bias + 0.05, tex: 'hatch' });
}
void (null as unknown as [V3, Frame, Scene, RC, Sol]);
export { V, add, mul, norm, sub };
