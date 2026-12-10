// "Mirrorbrand" — a blade of living glass that grows out of the demon's right palm. `wOut` (0..1) = how far it has grown.
import { V, add, mul, proj } from '../../../../engine/studio/math3';
import { BuildCtx, WeaponSpec } from '../../../../engine/studio/character';
import { weaponPt } from '../../../../engine/studio/weaponkit';
import { crystal } from '../../../../engine/studio/crystal';
import { glow, rgba } from '../../../../engine/studio/paint';

export const MIRRORBRAND: WeaponSpec = { id: 'mirrorbrand', name: 'Mirrorbrand', gripS: 12, span: 0, length: 150 };
export function drawMirrorbrand(c: BuildCtx, grow: number, bias = 0.2) {
  const { sc, rc, sol } = c;
  const L = MIRRORBRAND.length * Math.max(0.05, grow), P = (s: number, y = 0, z = 0) => weaponPt(sol, MIRRORBRAND, s, y, z);
  const prof: [number, number][] = [[-6, 2.6], [8, 4.6], [40, 6.4], [80, 5.4], [L * 0.86, 4.2], [L, 0]];
  const pts = prof.flatMap(([s, w]) => [P(s, 0, w), P(s, 0, -w), P(s, w > 3 ? 1.6 : 0, 0), P(s, w > 3 ? -1.6 : 0, 0)]);
  crystal(sc, rc, pts, 91, { bias, glints: 2, lw: 1.5, after: undefined });
  // secondary shard-blades along the spine (jagged edge)
  for (let i = 0; i < 4; i++) { const s = 34 + i * 24 * grow; if (s > L - 6) break; crystal(sc, rc, [P(s, 0, 7), P(s + 10, 0, 10 + i * 2), P(s + 22, 0, 8), P(s + 6, 1.5, 8)], 120 + i, { bias: bias + 0.02, lw: 1 }); }
  const t = proj(P(L), rc.view);
  sc.add(proj(P(L * 0.5), rc.view).d + 1, () => { const g = rc.g; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, t.x, t.y, 20 * rc.view.s, '#aef6ff', 0.5 * grow); g.restore(); });
  void V; void add; void mul; void rgba;
}
