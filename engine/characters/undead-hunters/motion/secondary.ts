import { lerp } from '../core/math';
import type { DrawCtx, J, Rig } from '../core/types';
import type { Pt } from '../core/math';

/**
 * Deterministic secondary motion. Instead of integrating a stateful simulation (which would break
 * random-access frame rendering) every chain point samples the *rig history*: point i of a chain follows the
 * anchor as it was `i * lag` seconds ago, plus wind and gravity terms driven by closed-form functions of time.
 * Result: cloth, hair and ribbons that lag, overshoot and settle, identical on every render of the same frame.
 */
export interface ChainOpts {
  n: number;                       // segments
  rest: (i: number, u: number) => Pt; // rest offset of point i relative to anchor (screen units)
  drag?: number;                   // how much of anchor history is followed (0..1.6)
  wave?: number; waveF?: number; wavePh?: number; // sine wind amplitude (units), frequency, phase / index
  waveAxis?: Pt;
  speed?: number;                  // clip root speed drag
  seed?: number;
}

export function sample(hist: Rig[], u: number, pick: (r: Rig) => J): Pt {
  const K = hist.length - 1;
  const f = Math.max(0, Math.min(K, u * K));
  const k0 = Math.floor(f), k1 = Math.min(K, k0 + 1), w = f - k0;
  const a = pick(hist[k0]), b = pick(hist[k1]);
  return { x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w) };
}

export function chain(c: DrawCtx, pick: (r: Rig) => J, o: ChainOpts): Pt[] {
  const a0 = pick(c.hist[0]);
  const pts: Pt[] = [];
  const drag = o.drag ?? 1;
  const ax = o.waveAxis || { x: 1, y: 0.25 };
  const sinY = Math.sin(c.yaw);
  for (let i = 0; i <= o.n; i++) {
    const u = i / o.n;
    const lagged = sample(c.hist, u, pick);
    const r = o.rest(i, u);
    const wv = Math.sin(c.t * (o.waveF ?? 2.4) * Math.PI * 2 - i * (o.wavePh ?? 0.7) + (o.seed ?? 0)) * (o.wave ?? 0) * u * u;
    const wv2 = Math.sin(c.t * (o.waveF ?? 2.4) * 1.7 * Math.PI * 2 - i * (o.wavePh ?? 0.7) * 1.3 + 2 + (o.seed ?? 0)) * (o.wave ?? 0) * 0.5 * u;
    const sp = (o.speed ?? c.speedDrag) * 0.06 * Math.pow(u, 1.2);
    pts.push({
      x: a0.x + r.x + (lagged.x - a0.x) * drag + (wv + wv2) * ax.x - sinY * sp * 1.0 - (sinY === 0 ? 0 : 0),
      y: a0.y + r.y + (lagged.y - a0.y) * drag * 0.8 + (wv - wv2) * ax.y - Math.min(sp * 0.5, 10) * 0,
    });
  }
  return pts;
}
