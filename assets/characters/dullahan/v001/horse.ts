// The Dullahan's spectral warhorse — "Mournmare": ink-black hide over a faint rib-glow, ghost-fire mane/tail/hooves,
// tattered funeral caparison and black iron barding. Rendered from the shared quadruped rig (engine/studio/quadruped.ts).
import { V, V3, add, fp, mul, norm, proj, sub, Frame } from '../../../../engine/studio/math3';
import { M, Mat, glow, loft, loftCurve, rgba, ribbon, solid, strokeCurve, Ring, mix } from '../../../../engine/studio/paint';
import { balls, capsule } from '../../../../engine/studio/body';
import { sheet } from '../../../../engine/studio/hair';
import { flame, additive } from '../../../../engine/studio/fxlib';
import { QSol, LegId } from '../../../../engine/studio/quadruped';
import { BuildCtx, Evaluated } from '../../../../engine/studio/character';
import { trailChain } from '../../../../engine/studio/body';

export const coat = M('#141a33', { light: '#5a78b0', shadow: '#070a18', outline: '#04050d', rim: '#4be3ff' });
export const iron = M('#2a2f3c', { light: '#8fa0bf', shadow: '#0f121b', outline: '#06070c', rim: '#7ff0ff' });
const cloth = M('#1d2b2e', { light: '#3f6e68', shadow: '#0a1418', outline: '#050b0e', rim: '#6dffc0' });
export const GHOST = '#38e8c8', GHOST2 = '#bafff0';

export function drawHorse(c: BuildCtx, hs: QSol, fxk = 0) {
  const { sc, rc } = c;
  const q = hs.q, B = hs.B, body = hs.body;
  const up = body.y, right = body.z;
  const near = (v: V3) => proj(v, rc.view);
  // ---------------- legs
  (['LF', 'RF', 'LH', 'RH'] as LegId[]).forEach((id) => {
    const L = hs.legs[id], fore = id[1] === 'F';
    const pts = [L.hip, L.knee, L.ankle, L.hoof];
    ribbon(sc, rc, pts, fore ? [11, 7.4, 4.8, 5.4] : [14.5, 8.2, 4.6, 5.4], coat, { tex: 'hatch', seg: 3 });
    // greave / knee plate on the horse's armoured legs
    capsule(sc, rc, add(L.knee, mul(sub(L.ankle, L.knee), 0.05)), add(L.knee, mul(sub(L.ankle, L.knee), 0.5)), 6.6, 5.2, iron, { bias: 0.05, round: 2.5 });
    // ghost-fire hoof
    const h = near(L.hoof), a = near(L.ankle);
    const mid = (L.hoof.z + L.hip.z) / 2;
    sc.add((proj(L.hoof, rc.view).d) + 0.5 + mid * 0.0, () => {
      const g = rc.g;
      for (let k = 0; k < 3; k++) flame(g, h.x + (k - 1) * 4 * rc.view.s, h.y + 2, -Math.PI / 2 + (k - 1) * 0.35, (34 + k * 6 + L.swing * 14) * rc.view.s, 6 * rc.view.s, rc.time * 1.5, 40 + k + (id === 'LF' ? 1 : id === 'RF' ? 7 : id === 'LH' ? 13 : 21), '#1ba58f', GHOST2, 0.8);
      glow(g, a.x, a.y, 14 * rc.view.s, GHOST, 0.25 + fxk * 0.3);
    });
  });
  // ---------------- barrel
  const xs: [number, number, number][] = [[-70, 22, 24], [-48, 26.5, 28], [-18, 27, 30], [14, 27, 30.5], [42, 25.5, 29.5], [60, 20.5, 25], [68, 14, 18]];
  const rings: Ring[] = xs.map(([x, w, h]) => ({ c: B(x, 2, 0), ax: mul(right, w), az: mul(up, h) }));
  loft(sc, rc, rings, coat, {
    bias: 0.2, tex: 'hatch',
    decals: () => {
      for (let k = 0; k < 6; k++) { const t = 0.3 + k * 0.095; strokeCurve(rc, loftCurve(rc, rings, [[t, -128], [t + 0.03, -60], [t, -24]], 1.01, 8), '#6fe9ff', 1.7, 0.34 + 0.3 * fxk); strokeCurve(rc, loftCurve(rc, rings, [[t, 128], [t + 0.03, 60], [t, 24]], 1.01, 8), '#6fe9ff', 1.7, 0.34 + 0.3 * fxk); }
      strokeCurve(rc, loftCurve(rc, rings, [[0.05, 0], [0.95, 0]], 1.01, 12), '#0a0d1c', 2, 0.6);
    },
  });
  // peytral (chest armour) + glowing rune
  const chestPts = balls([B(58, -4, -14), B(58, -4, 14), B(52, 14, 0), B(60, -16, 0), B(46, -6, 0)], [11, 11, 12, 8, 10], 3, 8);
  solid(sc, rc, chestPts, iron, { bias: 1.5, round: 5, after: (bb) => { const g = rc.g; glow(g, bb.c.x, bb.c.y, bb.r * 0.5, GHOST, 0.45 + 0.3 * fxk); g.strokeStyle = rgba(GHOST2, 0.8); g.lineWidth = 1.5; g.beginPath(); g.arc(bb.c.x, bb.c.y, bb.r * 0.28, 0, 7); g.moveTo(bb.c.x - bb.r * 0.28, bb.c.y); g.lineTo(bb.c.x + bb.r * 0.28, bb.c.y); g.stroke(); } });
  // ---------------- caparison (tattered funeral cloth), both flanks
  for (const sd of [-1, 1]) {
    const mk = (x: number, k: number) => trailChain(c, (ev: Evaluated) => (ev.extra?.horseB ? ev.extra.horseB(x, 22, sd * 26) : B(x, 22, sd * 26)), 3, 17, { lag: 0.05, sway: 0.7, phase: k + sd, fall: norm(V(-0.2, -1, sd * 0.35)) });
    sheet(sc, rc, mk(-30, 0), mk(30, 1.4), cloth, { bias: sd * 0.8, folds: 3, ragged: 4, after: (bb) => { const g = rc.g; additive(g, () => { glow(g, bb.c.x, bb.y1, bb.r * 0.5, GHOST, 0.18); }); } });
  }
  // ---------------- neck with crinet plates and ghost mane
  const nr: Ring[] = hs.neck.map((p, i) => ({ c: p, ax: mul(right, 17 - i * 2.4), az: mul(norm(fp(body, 0, 1, 0)), 0.001 + 15 - i * 2.2) }));
  // neck rings need an axis perpendicular to the neck direction in the sagittal plane
  const nrr: Ring[] = hs.neck.map((p, i) => {
    const nxt = hs.neck[Math.min(hs.neck.length - 1, i + 1)], prv = hs.neck[Math.max(0, i - 1)];
    const d = norm(sub(nxt, prv)), perp = norm(V(-d.y, d.x, 0));
    return { c: p, ax: mul(right, 17 - i * 2.6), az: mul(perp, 18 - i * 2.8) };
  });
  void nr;
  loft(sc, rc, nrr, coat, { bias: 0.6, tex: 'hatch' });
  for (let i = 0; i < 4; i++) capsule(sc, rc, add(hs.neck[i], V(0, 0, 0)), hs.neck[i + 1], 15 - i * 2.2, 14 - i * 2.2, iron, { bias: 0.9 + i * 0.01, round: 4, shadow: 0.7 });
  // ---------------- head
  const H = hs.headF;
  const P = (x: number, y: number, z: number) => fp(H, x, y, z);
  const skull = balls([P(4, 0, 0), P(22, -2, 0), P(40, -6, 0), P(56, -10, 0)], [11.5, 10.5, 8, 6.6], 3, 9);
  solid(sc, rc, [...skull, ...balls([P(50, -16, 0), P(30, -12, 0)], [5, 8], 2, 6)], coat, { bias: 1.0, round: 6, tex: 'hatch' });
  // chanfron (face plate)
  solid(sc, rc, balls([P(14, 6, 0), P(34, -1, 0), P(52, -6, 0)], [9, 7.3, 6], 3, 8), iron, {
    bias: 1.2, round: 3.5,
    after: (bb) => { glow(rc.g, bb.c.x, bb.c.y, bb.r * 0.6, GHOST, 0.25 + 0.25 * fxk); },
  });
  // eyes (hollow ghost-fire) on both sides
  for (const sd of [-1, 1]) {
    const e = P(18, 5, sd * 10.5), E = proj(e, rc.view);
    const vis = ((norm(sub(e, H.o)).x * 0 + 1) > 0);
    sc.add(E.d + 1.4 + (sd > 0 ? 0.3 : -0.3), () => {
      const g = rc.g, s = rc.view.s;
      if (!vis) return;
      additive(g, () => glow(g, E.x, E.y, 16 * s * (1 + 0.4 * q.eye), '#ffb04a', 0.55));
      g.fillStyle = '#fff3c8'; g.beginPath(); g.ellipse(E.x, E.y, 3.8 * s, 2.5 * s * Math.min(1.4, q.eye + 0.2), -0.25, 0, 7); g.fill();
    });
  }
  // ears
  for (const sd of [-1, 1]) {
    const ear = [P(0, 8, sd * 5), P(-5 - q.ears * 4, 26, sd * (7 + q.ears * 3)), P(3, 11, sd * 9)];
    solid(sc, rc, ear, coat, { bias: 0.9, round: 2, lw: 1.2 });
  }
  // lower jaw
  solid(sc, rc, balls([P(14, -12, 0), P(48, -16 - q.jaw * 8, 0)], [7.5, 4.4], 2, 7), coat, { bias: 0.95 });
  // ghost mane along the crest + tail
  const crest = [...hs.neck, hs.poll];
  sc.add(proj(hs.neck[2], rc.view).d - 0.5, () => {
    const g = rc.g, s = rc.view.s;
    crest.forEach((p, i) => {
      const P0 = proj(p, rc.view), lag = c.at(-0.05 * (i + 1)).extra?.horse?.neck?.[Math.min(i, 4)] ?? p, L = proj(lag, rc.view);
      const back = Math.atan2(P0.y - L.y + 8, P0.x - L.x - 26 * Math.sign(Math.cos(rc.view.yaw * Math.PI / 180) || 1)) ;
      for (let k = 0; k < 2; k++) flame(g, P0.x, P0.y, back + (k - 0.5) * 0.7 - 0.4, (48 + i * 5) * s, 9 * s, rc.time * 1.2, 3 + i * 5 + k, '#1ba58f', GHOST2, 0.8);
    });
  });
  const tail = trailChain(c, (ev: Evaluated) => (ev.extra?.horseB ? ev.extra.horseB(-70, 14, 0) : hs.tailRoot), 5, 17, { lag: 0.06, sway: 0.9 + q.tail, fall: norm(V(-0.5, -1, 0)), drag: 2 });
  sc.add(proj(hs.tailRoot, rc.view).d - 0.4, () => {
    const g = rc.g, s = rc.view.s;
    const T = tail.map((p) => proj(p, rc.view));
    for (let k = 0; k < 4; k++) { const a = T[Math.min(k + 1, T.length - 1)], b = T[T.length - 1]; flame(g, T[0].x, T[0].y, Math.atan2(b.y - T[0].y + k * 6, b.x - T[0].x) + (k - 1.5) * 0.12, Math.hypot(b.x - T[0].x, b.y - T[0].y) * (0.9 + k * 0.1) + 20 * s, 10 * s, rc.time * 1.3, 90 + k * 3, '#1ba58f', GHOST2, 0.9); void a; }
  });
  void mix;
}
export type { Mat };
