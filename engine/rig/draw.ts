// SVG path helpers shared by character and creature rigs.
import { Vec } from '../core/math';

export const f1 = (n: number) => n.toFixed(1);

/** Tapered capsule between two joints. */
export function limbPath(a: Vec, b: Vec, wa: number, wb: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  return (
    `M${f1(a.x + nx * wa)},${f1(a.y + ny * wa)} L${f1(b.x + nx * wb)},${f1(b.y + ny * wb)} ` +
    `A${f1(wb)} ${f1(wb)} 0 0 0 ${f1(b.x - nx * wb)},${f1(b.y - ny * wb)} L${f1(a.x - nx * wa)},${f1(a.y - ny * wa)} ` +
    `A${f1(wa)} ${f1(wa)} 0 0 0 ${f1(a.x + nx * wa)},${f1(a.y + ny * wa)}Z`
  );
}
/** edge line on the +normal side (for rim light) or -normal side (shadow). */
export function edgeLine(a: Vec, b: Vec, wa: number, wb: number, side: 1 | -1): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * side;
  const ny = (dx / l) * side;
  return `M${f1(a.x + nx * wa)},${f1(a.y + ny * wa)} L${f1(b.x + nx * wb)},${f1(b.y + ny * wb)}`;
}

/** Smooth open polyline (quadratic through midpoints). */
export function smoothLine(pts: Vec[]): string {
  if (pts.length < 2) return '';
  let d = `M${f1(pts[0].x)},${f1(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q${f1(pts[i].x)},${f1(pts[i].y)} ${f1(mx)},${f1(my)}`;
  }
  const l = pts[pts.length - 1];
  return d + ` L${f1(l.x)},${f1(l.y)}`;
}
/** Closed tapered ribbon along a centreline with per-point half widths. */
export function ribbonPath(pts: Vec[], widths: number[]): string {
  const left: Vec[] = [];
  const right: Vec[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    left.push({ x: p.x + nx * widths[i], y: p.y + ny * widths[i] });
    right.push({ x: p.x - nx * widths[i], y: p.y - ny * widths[i] });
  });
  const ls = smoothLine(left);
  const rs = smoothLine(right.reverse());
  return ls + ' L' + rs.slice(1) + 'Z';
}
