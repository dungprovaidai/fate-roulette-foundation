// Face + head construction. Features live on the head ellipsoid in tangent space, so eyes/brows/mouth foreshorten and
// shear correctly in front, three-quarter, profile and back views. Expression is a small set of continuous parameters.
import { Frame, P2, V, V3, View, facing, fd, fp, norm, projDir, proj } from './math3';
import { G, Mat, RC, Scene, rgba, solid, mix, darken, lighten } from './paint';
import { HPose } from './humanoid';

export interface FaceParams { eyes: number; brow: number; raise: number; mouth: number; smile: number; gx: number; gy: number; pupil: number; tired: number; aux: number }
export const EXPRESSIONS: Record<string, FaceParams> = {
  neutral: { eyes: 1, brow: 0, raise: 0, mouth: 0, smile: 0, gx: 0, gy: 0, pupil: 0.7, tired: 0, aux: 0 },
  angry: { eyes: 0.82, brow: -1, raise: -0.35, mouth: 0.28, smile: -0.7, gx: 0, gy: 0, pupil: 0.55, tired: 0, aux: 0 },
  fearful: { eyes: 1.3, brow: 0.9, raise: 0.75, mouth: 0.42, smile: -0.35, gx: 0, gy: -0.1, pupil: 0.4, tired: 0.1, aux: 0 },
  confident: { eyes: 0.9, brow: -0.28, raise: 0.22, mouth: 0.04, smile: 0.62, gx: 0, gy: 0, pupil: 0.7, tired: 0, aux: 0 },
  surprised: { eyes: 1.38, brow: 0.25, raise: 1, mouth: 0.62, smile: 0, gx: 0, gy: 0, pupil: 0.45, tired: 0, aux: 0 },
  exhausted: { eyes: 0.48, brow: 0.55, raise: -0.25, mouth: 0.25, smile: -0.4, gx: 0, gy: 0.35, pupil: 0.8, tired: 1, aux: 0 },
  injured: { eyes: 0.62, brow: 0.7, raise: 0.1, mouth: 0.32, smile: -0.75, gx: 0, gy: 0.25, pupil: 0.65, tired: 0.7, aux: 0 },
};
export const EXPRESSION_IDS = Object.keys(EXPRESSIONS);
export function resolveFace(expr: string, p: HPose, custom?: Record<string, Partial<FaceParams>>): FaceParams {
  const base: FaceParams = { ...EXPRESSIONS.neutral, ...(EXPRESSIONS[expr] ?? {}), ...(custom?.[expr] ?? {}) };
  return {
    ...base,
    eyes: Math.max(0, base.eyes + p.eyes), brow: Math.max(-1.2, Math.min(1.2, base.brow + p.brow)), raise: base.raise + p.raise,
    mouth: Math.max(0, base.mouth + p.mouth), smile: base.smile + p.smile, gx: base.gx + p.gx, gy: base.gy + p.gy, aux: base.aux + p.aux,
  };
}

export interface HeadShape { fwd: number; up: number; side: number; chin: number; chinDrop: number; jawW: number; nose: number; cheek: number; ear: number }
export const DEFAULT_HEAD: HeadShape = { fwd: 0.92, up: 1.04, side: 0.84, chin: 0.56, chinDrop: 1.14, jawW: 0.62, nose: 0.2, cheek: 0.74, ear: 0.18 };
export interface EyeDesign { iris: string; iris2: string; sclera: string; lash: string; w: number; h: number; slant: number; lon: number; lat: number; glow?: boolean; slit?: boolean; ringed?: boolean }
export interface FaceDesign {
  skin: Mat; eye: EyeDesign; brow: { color: string; w: number; thick: number; lat: number }; lip: string; teeth?: string; fangs?: boolean; mouthLat?: number;
  extra?: (c: FaceCtx) => void; hidden?: boolean; blush?: string;
}
export interface HeadRig { F: Frame; R: number }
export interface FeatureFrame { x: number; y: number; ux: number; uy: number; vx: number; vy: number; vis: number }
export interface FaceCtx { g: G; rc: RC; at: (lon: number, lat: number, fn: (g: G, vis: number) => void) => void; ff: (lon: number, lat: number) => FeatureFrame; R: number; f: FaceParams; fd: FaceDesign }

export function featureFrame(rc: RC, h: HeadRig, s: HeadShape, lon: number, lat: number): FeatureFrame {
  const ph = (lon * Math.PI) / 180, la = (lat * Math.PI) / 180;
  const rx = s.fwd * h.R, ry = s.up * h.R, rz = s.side * h.R;
  const p = fp(h.F, rx * Math.cos(la) * Math.cos(ph), ry * Math.sin(la), rz * Math.cos(la) * Math.sin(ph));
  const th = norm(fd(h.F, -rx * Math.cos(la) * Math.sin(ph), 0, rz * Math.cos(la) * Math.cos(ph)));
  const tv = norm(fd(h.F, -rx * Math.sin(la) * Math.cos(ph), ry * Math.cos(la), -rz * Math.sin(la) * Math.sin(ph)));
  const n = norm(fd(h.F, Math.cos(la) * Math.cos(ph) / rx, Math.sin(la) / ry, Math.cos(la) * Math.sin(ph) / rz));
  const P = proj(p, rc.view), u = projDir(th, rc.view), v = projDir(tv, rc.view);
  return { x: P.x, y: P.y, ux: u.x * h.R, uy: u.y * h.R, vx: v.x * h.R, vy: v.y * h.R, vis: facing(n, rc.view) };
}
export function headPoints(h: HeadRig, s: HeadShape): V3[] {
  const R = h.R, F = h.F;
  const pts: V3[] = [];
  for (let i = 0; i <= 6; i++) {
    const la = (-90 + 30 * i) * Math.PI / 180;
    for (let j = 0; j < 12; j++) {
      const lo = (j * 30) * Math.PI / 180;
      pts.push(fp(F, s.fwd * R * Math.cos(la) * Math.cos(lo), s.up * R * Math.sin(la), s.side * R * Math.cos(la) * Math.sin(lo)));
    }
  }
  pts.push(fp(F, s.chin * R, -s.chinDrop * R, 0), fp(F, s.chin * R * 0.7, -s.chinDrop * R * 0.96, s.chin * R * 0.35), fp(F, s.chin * R * 0.7, -s.chinDrop * R * 0.96, -s.chin * R * 0.35));
  pts.push(fp(F, 0.05 * R, -0.78 * R, s.jawW * R), fp(F, 0.05 * R, -0.78 * R, -s.jawW * R), fp(F, 0.48 * R, -0.42 * R, s.cheek * R), fp(F, 0.48 * R, -0.42 * R, -s.cheek * R));
  pts.push(fp(F, (s.fwd + s.nose) * R, -0.14 * R, 0), fp(F, (s.fwd + s.nose * 0.7) * R, -0.02 * R, 0));
  return pts;
}

function eyePath(g: G, hw: number, top: number, bot: number, tilt: number, s: number) {
  const oy = tilt * hw, iy = -tilt * hw * 0.55, mid = (oy + iy) / 2;
  g.moveTo(-s * hw, iy); g.quadraticCurveTo(s * 0.12 * hw, mid + top * 2, s * hw, oy); g.quadraticCurveTo(s * 0.0, mid - bot * 2, -s * hw, iy);
  g.closePath();
}
function drawEye(c: FaceCtx, s: number) {
  const { g, fd: D, f } = c;
  const e = D.eye;
  const hw = 0.25 * e.w, open = Math.min(1.4, f.eyes);
  const top = 0.17 * e.h * open, bot = 0.085 * e.h * Math.min(open, 1) + 0.02;
  const tilt = e.slant + (-f.brow < 0 ? 0 : 0.0) - f.brow * 0.07;
  c.at(s * e.lon, e.lat, (g2) => {
    // socket shadow + eye bag
    g2.fillStyle = rgba(darken(D.skin.shadow, 0.2), 0.28 + f.tired * 0.3);
    g2.beginPath(); g2.ellipse(0, -0.02, hw * 1.35, top * 1.7 + 0.1, 0, 0, Math.PI * 2); g2.fill();
    if (f.tired > 0.05) { g2.strokeStyle = rgba(D.skin.shadow, 0.5 * f.tired); g2.lineWidth = 0.03; g2.beginPath(); g2.arc(0, -0.01, hw * 0.95, 0.15 * Math.PI, 0.85 * Math.PI); g2.stroke(); }
    g2.save(); g2.beginPath(); eyePath(g2, hw, top, bot, tilt, s); g2.fillStyle = e.sclera; g2.fill(); g2.clip();
    // iris
    const ix = f.gx * 0.07 + s * 0.0, iy = f.gy * 0.045 - 0.01, ir = 0.17 * Math.min(e.w, e.h * 1.2) + 0.015;
    if (e.glow) { const gl = g2.createRadialGradient(ix, iy, 0, ix, iy, ir * 3); gl.addColorStop(0, rgba(e.iris2, 0.9)); gl.addColorStop(1, rgba(e.iris2, 0)); g2.fillStyle = gl; g2.fillRect(-0.7, -0.5, 1.4, 1); }
    const grd = g2.createLinearGradient(0, iy + ir, 0, iy - ir);
    grd.addColorStop(0, e.iris2); grd.addColorStop(0.55, e.iris); grd.addColorStop(1, darken(e.iris, 0.55));
    g2.fillStyle = grd; g2.beginPath(); g2.ellipse(ix, iy, ir, ir * 1.12, 0, 0, Math.PI * 2); g2.fill();
    if (e.ringed) { g2.strokeStyle = rgba(darken(e.iris, 0.6), 0.9); g2.lineWidth = 0.025; g2.beginPath(); g2.ellipse(ix, iy, ir * 0.98, ir * 1.1, 0, 0, Math.PI * 2); g2.stroke(); }
    g2.fillStyle = e.glow ? '#fff' : '#06040a'; g2.beginPath();
    if (e.slit) g2.ellipse(ix, iy, ir * 0.16, ir * 0.95, 0, 0, Math.PI * 2); else g2.ellipse(ix, iy, ir * (0.28 + f.pupil * 0.34), ir * (0.28 + f.pupil * 0.34), 0, 0, Math.PI * 2);
    g2.fill();
    g2.fillStyle = 'rgba(255,255,255,0.95)'; g2.beginPath(); g2.arc(ix - ir * 0.34, iy + ir * 0.4, ir * 0.24, 0, Math.PI * 2); g2.fill();
    g2.fillStyle = 'rgba(255,255,255,0.6)'; g2.beginPath(); g2.arc(ix + ir * 0.38, iy - ir * 0.42, ir * 0.11, 0, Math.PI * 2); g2.fill();
    // upper lid shadow
    g2.fillStyle = rgba(D.skin.outline, 0.45); g2.beginPath(); g2.rect(-hw * 1.2, top * 0.2, hw * 2.4, top * 2); g2.fill();
    g2.restore();
    // lids and lashes
    const oy = tilt * hw, iyy = -tilt * hw * 0.55, mid = (oy + iyy) / 2;
    g2.strokeStyle = e.lash; g2.lineCap = 'round'; g2.lineJoin = 'round'; g2.lineWidth = 0.062 + 0.02 * (1 - Math.min(open, 1));
    g2.beginPath(); g2.moveTo(-s * hw, iyy); g2.quadraticCurveTo(s * 0.12 * hw, mid + top * 2, s * hw, oy); g2.lineTo(s * (hw + 0.075), oy + 0.045); g2.stroke();
    g2.lineWidth = 0.022; g2.strokeStyle = rgba(e.lash, 0.55);
    g2.beginPath(); g2.moveTo(-s * hw, iyy); g2.quadraticCurveTo(0, mid - bot * 2, s * hw, oy); g2.stroke();
  });
  void g;
}
function drawBrow(c: FaceCtx, s: number) {
  const { fd: D, f } = c;
  const b = D.brow;
  c.at(s * D.eye.lon, D.eye.lat, (g) => {
    const inY = b.lat + 0.1 * f.brow + 0.11 * f.raise, outY = b.lat + 0.03 - 0.045 * f.brow + 0.09 * f.raise;
    const iX = -s * 0.27 * b.w, oX = s * 0.34 * b.w;
    const mY = (inY + outY) / 2 + 0.035 - 0.04 * Math.max(0, -f.brow) * 0.0;
    const th = 0.06 * b.thick;
    g.fillStyle = b.color; g.beginPath();
    g.moveTo(iX, inY - th * 0.2); g.quadraticCurveTo((iX + oX) / 2, mY + th * 1.4, oX, outY); g.quadraticCurveTo((iX + oX) / 2, mY - th * 1.0, iX, inY - th * 1.4);
    g.closePath(); g.fill();
  });
}
function drawMouth(c: FaceCtx) {
  const { fd: D, f } = c;
  c.at(0, D.mouthLat ?? -37, (g) => {
    const hw = 0.27, sm = f.smile, op = f.mouth * 0.2;
    const cy = sm * 0.06, my = -sm * 0.035;
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (op > 0.02) {
      g.fillStyle = '#2a0b14'; g.beginPath(); g.moveTo(-hw, cy); g.quadraticCurveTo(0, my + 0.03, hw, cy); g.quadraticCurveTo(0, my - op * 2.1, -hw, cy); g.fill();
      if (D.teeth) { g.save(); g.clip(); g.fillStyle = D.teeth; g.fillRect(-hw, my - 0.01, hw * 2, 0.07); g.restore(); }
      g.fillStyle = rgba(mix(D.lip, '#ff6a7a', 0.4), 0.75); g.beginPath(); g.ellipse(0, my - op * 1.25, hw * 0.4, op * 0.45, 0, 0, Math.PI * 2); g.fill();
    }
    if (D.fangs && op > 0.02) { g.fillStyle = '#f2ead8'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.13, my + 0.01); g.lineTo(s * 0.17, my - 0.09); g.lineTo(s * 0.09, my + 0.01); g.fill(); } }
    g.strokeStyle = darken(D.lip, 0.55); g.lineWidth = 0.034;
    g.beginPath(); g.moveTo(-hw, cy); g.quadraticCurveTo(0, my + 0.03, hw, cy); g.stroke();
    g.fillStyle = rgba(D.lip, 0.85); g.beginPath(); g.moveTo(-hw * 0.7, cy - 0.01); g.quadraticCurveTo(0, my - 0.06 - op * 1.6, hw * 0.7, cy - 0.01); g.quadraticCurveTo(0, my + 0.02 - op * 1.6, -hw * 0.7, cy - 0.01); g.fill();
  });
}
function drawNose(c: FaceCtx, sdw: string) {
  c.at(0, -9, (g) => {
    g.strokeStyle = rgba(sdw, 0.55); g.lineWidth = 0.035; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0.05, 0.22); g.quadraticCurveTo(0.09, 0.02, 0.07, -0.1); g.stroke();
    g.fillStyle = rgba(sdw, 0.5); g.beginPath(); g.ellipse(-0.06, -0.12, 0.045, 0.03, 0.3, 0, Math.PI * 2); g.ellipse(0.12, -0.12, 0.04, 0.03, -0.3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = rgba('#ffffff', 0.18); g.lineWidth = 0.03; g.beginPath(); g.moveTo(-0.025, 0.2); g.lineTo(-0.03, -0.05); g.stroke();
  });
}

export interface HeadOpts { bias?: number; shape?: HeadShape; extraPts?: V3[]; round?: number; before?: () => void }
/** Adds the head (skull + jaw + nose silhouette, ears, face features) as one depth-sorted item. */
export function addHead(sc: Scene, rc: RC, h: HeadRig, fd2: FaceDesign, f: FaceParams, o: HeadOpts = {}) {
  const s = o.shape ?? DEFAULT_HEAD;
  const pts = [...headPoints(h, s), ...(o.extraPts ?? [])];
  const F = h.F, R = h.R;
  // ears
  for (const sd of [-1, 1]) {
    const c = fp(F, -0.05 * R, -0.05 * R, sd * s.side * R * 0.97);
    const ear = [c, fp(F, -0.2 * R, 0.25 * R, sd * (s.side + s.ear) * R), fp(F, -0.28 * R, -0.18 * R, sd * (s.side + s.ear * 0.8) * R), fp(F, -0.05 * R, -0.36 * R, sd * s.side * R)];
    solid(sc, rc, ear, fd2.skin, { bias: o.bias ?? 0, round: R * 0.1, lw: 1 });
  }
  const mk = () => {
    const ctx = (g: G): FaceCtx => ({
      g, rc, R, f, fd: fd2,
      at: (lon, lat, fn) => { const ff = featureFrame(rc, h, s, lon, lat); if (ff.vis <= 0.04) return; g.save(); g.globalAlpha *= Math.min(1, ff.vis * 3); g.transform(ff.ux, ff.uy, ff.vx, ff.vy, ff.x, ff.y); fn(g, ff.vis); g.restore(); },
      ff: (lon, lat) => featureFrame(rc, h, s, lon, lat),
    });
    return ctx;
  };
  const make = mk();
  solid(sc, rc, pts, fd2.skin, {
    bias: (o.bias ?? 0) + 0.2, round: o.round ?? R * 0.32, tex: 'none',
    after: () => {
      const c = make(rc.g);
      if (fd2.hidden) { fd2.extra?.(c); return; }
      if (fd2.blush) c.at(0, -18, (g) => { for (const sd of [-1, 1]) { g.fillStyle = rgba(fd2.blush!, 0.25 + f.tired * 0.1); g.beginPath(); g.ellipse(sd * 0.52, 0, 0.2, 0.11, 0, 0, Math.PI * 2); g.fill(); } });
      drawNose(c, fd2.skin.shadow);
      drawMouth(c);
      drawEye(c, -1); drawEye(c, 1);
      drawBrow(c, -1); drawBrow(c, 1);
      fd2.extra?.(c);
    },
  });
  void V; void lighten; void ({} as View); void ({} as P2);
}
