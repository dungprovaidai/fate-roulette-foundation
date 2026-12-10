// Hair / hood / helmet shells and braids built on the head ellipsoid.
import { Frame, P2, V, V3, add, fd, facing, fp, mul, norm, proj, sub } from './math3';
import { HeadShape, DEFAULT_HEAD } from './face';
import { Mat, RC, Scene, ribbon, solid, SolidOpts, rgba, darken, lighten, paint } from './paint';

/** points on the head ellipsoid shell between lon/lat ranges (deg). lon 0 = forward, 90 = right, 180 = back. k = inflation. */
export function shell(F: Frame, R: number, lon0: number, lon1: number, lat0: number, lat1: number, k = 1.08, s: HeadShape = DEFAULT_HEAD, nLon = 9, nLat = 5, off: V3 = V(0, 0, 0)): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= nLat; i++) {
    const la = (lat0 + ((lat1 - lat0) * i) / nLat) * Math.PI / 180;
    for (let j = 0; j <= nLon; j++) {
      const lo = (lon0 + ((lon1 - lon0) * j) / nLon) * Math.PI / 180;
      out.push(fp(F, off.x * R + s.fwd * R * k * Math.cos(la) * Math.cos(lo), off.y * R + s.up * R * k * Math.sin(la), off.z * R + s.side * R * k * Math.cos(la) * Math.sin(lo)));
    }
  }
  return out;
}
/** Hair volume behind the face (drawn before the head in front views, after it in back views) + a top cap always over the head. */
export function hairMass(sc: Scene, rc: RC, F: Frame, R: number, m: Mat, o: { back?: number; k?: number; topLat?: number; bias?: number; drop?: number; sides?: boolean; round?: number } = {}) {
  const k = o.k ?? 1.1;
  const cy = Math.cos((rc.view.yaw * Math.PI) / 180);
  const vb = (o.bias ?? 3) * Math.pow(Math.abs(cy), 4); // only wins the depth tie in side views
  const backPts = shell(F, R, 80, 280, -50 - (o.drop ?? 0) * 40, 85, k);
  solid(sc, rc, backPts, m, { round: R * 0.35, bias: vb, tex: 'hatch' });
  solid(sc, rc, shell(F, R, -180, 180, o.topLat ?? 44, 88, k * 1.03, DEFAULT_HEAD, 16, 3), m, { round: R * 0.3, bias: 2.2, tex: 'hatch' });
}
/** Braid / rope segment with weave decals and optional beads. */
export function braid(sc: Scene, rc: RC, pts: V3[], r0: number, r1: number, m: Mat, o: { bead?: string; beadEvery?: number; bias?: number; weave?: boolean } = {}) {
  const n = pts.length;
  const radii = pts.map((_, i) => r0 + (r1 - r0) * (i / (n - 1)));
  const P = pts.map((p) => proj(p, rc.view));
  ribbon(sc, rc, pts, radii, m, {
    bias: o.bias ?? 0, tex: 'none',
    after: () => {
      const g = rc.g;
      if (o.weave !== false) {
        g.save(); g.strokeStyle = rgba(m.outline, 0.7); g.lineWidth = Math.max(0.8, r0 * rc.view.s * 0.18); g.lineCap = 'round';
        for (let i = 0; i < n - 1; i++) {
          const a = P[i], b = P[i + 1], w = radii[i] * rc.view.s;
          const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
          for (let k = 0; k < 2; k++) {
            const t = k / 2 + 0.2, cx = a.x + dx * t, cy = a.y + dy * t;
            g.beginPath(); g.moveTo(cx - nx * w * 0.8, cy - ny * w * 0.8); g.lineTo(cx + dx / l * w * 0.45, cy + dy / l * w * 0.45); g.lineTo(cx + nx * w * 0.8, cy + ny * w * 0.8); g.stroke();
          }
        }
        g.restore();
      }
      if (o.bead) {
        for (let i = 1; i < n; i += o.beadEvery ?? 2) {
          const p = P[i], w = radii[i] * rc.view.s * 1.25;
          g.fillStyle = o.bead; g.strokeStyle = darken(o.bead, 0.6); g.lineWidth = 1;
          g.beginPath(); g.arc(p.x, p.y, w, 0, 7); g.fill(); g.stroke();
          g.fillStyle = rgba(lighten(o.bead, 0.6), 0.8); g.beginPath(); g.arc(p.x - w * 0.3, p.y - w * 0.3, w * 0.3, 0, 7); g.fill();
        }
      }
    },
  });
}
/** Cloth sheet between two edge chains (cloaks, capes, banners). */
export function sheet(sc: Scene, rc: RC, L: V3[], Rr: V3[], m: Mat, o: SolidOpts & { folds?: number; hem?: (g: CanvasRenderingContext2D, e: P2[]) => void; ragged?: number } = {}) {
  const PL = L.map((p) => proj(p, rc.view)), PR = Rr.map((p) => proj(p, rc.view));
  let poly: P2[] = [...PL, ...PR.slice().reverse()];
  if (o.ragged) {
    // torn hem: zig-zag between the last points of both edges
    const a = PL[PL.length - 1], b = PR[PR.length - 1];
    const zz: P2[] = [];
    const n = 7;
    for (let i = 1; i < n; i++) { const t = i / n; zz.push({ x: a.x + (b.x - a.x) * t + (i % 2 ? 0 : 0), y: a.y + (b.y - a.y) * t + (i % 2 ? o.ragged * rc.view.s : -o.ragged * rc.view.s * 0.6) * (0.6 + 0.4 * Math.sin(i * 2.3)) }); }
    poly = [...PL, ...zz, ...PR.slice().reverse()];
  }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of poly) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const d = [...L, ...Rr].reduce((s, p) => s + proj(p, rc.view).d, 0) / (L.length + Rr.length) + (o.bias ?? 0);
  const c = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, r = Math.hypot(x1 - x0, y1 - y0) / 2.4;
  sc.add(d, () => {
    const g = rc.g;
    paint(rc, (gg: CanvasRenderingContext2D) => { gg.moveTo(poly[0].x, poly[0].y); for (let i = 1; i < poly.length; i++) gg.lineTo(poly[i].x, poly[i].y); gg.closePath(); }, m, { c, r, tex: o.tex ?? 'hatch', lw: o.lw, shadow: o.shadow, alpha: o.alpha });
    if (o.folds) {
      g.save(); g.strokeStyle = rgba(m.outline, 0.45); g.lineWidth = Math.max(1, r * 0.012); g.lineCap = 'round';
      const n = L.length;
      for (let f = 1; f <= o.folds; f++) {
        const u = f / (o.folds + 1);
        g.beginPath();
        for (let i = 0; i < n; i++) { const x = PL[i].x + (PR[i].x - PL[i].x) * u, y = PL[i].y + (PR[i].y - PL[i].y) * u; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
      }
      g.restore();
    }
    o.after?.({ x0, y0, x1, y1, c, r }, poly);
  });
}
export { add, mul, norm, sub };

/** circlet / headband following the skull at latitude `lat` (deg), width in head radii. */
export function headBand(sc: Scene, rc: RC, F: Frame, R: number, lat: number, w: number, m: Mat, bias = 1.5, k = 1.07) {
  const s = DEFAULT_HEAD, la = (lat * Math.PI) / 180;
  const seg: { p: P2; vis: boolean; d: number }[] = [];
  for (let lon = -180; lon <= 180; lon += 12) {
    const lo = (lon * Math.PI) / 180;
    const pt = fp(F, s.fwd * R * k * Math.cos(la) * Math.cos(lo), s.up * R * k * Math.sin(la), s.side * R * k * Math.cos(la) * Math.sin(lo));
    const n = fd(F, Math.cos(la) * Math.cos(lo) / s.fwd, Math.sin(la) / s.up, Math.cos(la) * Math.sin(lo) / s.side);
    const P = proj(pt, rc.view);
    seg.push({ p: { x: P.x, y: P.y }, vis: facing(norm(n), rc.view) > -0.05, d: P.d });
  }
  const d = proj(F.o, rc.view).d + bias;
  sc.add(d, () => {
    const g = rc.g;
    g.save(); g.lineCap = 'butt'; g.lineJoin = 'round';
    for (const [lw, col] of [[w * R * rc.view.s * 1.0 + 3, m.outline], [w * R * rc.view.s, m.base]] as [number, string][]) {
      g.strokeStyle = rc.c(col); g.lineWidth = lw; g.beginPath(); let pen = false;
      for (const q of seg) { if (q.vis) { if (!pen) { g.moveTo(q.p.x, q.p.y); pen = true; } else g.lineTo(q.p.x, q.p.y); } else pen = false; }
      g.stroke();
    }
    g.restore();
  });
}
