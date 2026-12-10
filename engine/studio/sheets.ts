// Portrait + design-sheet renderers. They draw the SAME procedural character model used for animation.
import { CharacterProps, ViewName, drawCharacter, getCharacter, getSockets, clipOf } from './character';
import { G, makeCanvas, rgba } from './paint';

export const PORTRAIT_SIZE = 1024;
/** Square portrait, transparent background, no text. Consistent framing from the module's `portrait` spec. */
export function renderPortrait(cv: any, id: string, size = PORTRAIT_SIZE) {
  const m = getCharacter(id)!;
  cv.width = size; cv.height = size;
  const g = cv.getContext('2d') as G;
  g.clearRect(0, 0, size, size);
  const pf = m.portrait, s = size / pf.frame.h, e = 6 * Math.PI / 180, yw = pf.view * Math.PI / 180;
  const props: CharacterProps = {
    characterId: id, frame: 0, localTime: pf.t, clip: pf.clip, x: size / 2 - pf.frame.cx * s * Math.cos(yw), y: size * 0.54 + pf.frame.cy * s * Math.cos(e), scale: s, view: pf.view,
    expression: pf.expression, weapon: pf.weapon, light: { preset: 'cinematic' }, shadow: false,
  };
  drawCharacter(g, props);
  return cv;
}
const label = (g: G, txt: string, x: number, y: number, size = 22, col = '#cfd6ee', align: CanvasTextAlign = 'left') => { g.font = `${size}px sans-serif`; g.fillStyle = col; g.textAlign = align; g.fillText(txt, x, y); };

export function renderDesignSheet(cv: any, id: string) {
  const m = getCharacter(id)!;
  const W = 2560, H = 1440;
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d') as G;
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#171430'); bg.addColorStop(1, '#07060f');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1; for (let x = 0; x < W; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  label(g, m.name.toUpperCase(), 48, 82, 60, '#f2f4ff'); label(g, `${m.role.toUpperCase()}  ·  ${m.version}  ·  PROPOSED DESIGN (not approved)`, 52, 120, 24, '#8d97c0'); label(g, m.tagline, 52, 152, 26, '#c3cbe8');
  // turnaround
  const views: [number, string][] = [[90, 'FRONT'], [52, 'THREE-QUARTER'], [0, 'SIDE'], [270, 'BACK']];
  const cw = 470, top = 190, chh = 860, sc = Math.min((chh * 0.9) / m.height, (cw * 0.94) / Math.max(m.shadow.rx * 2.4, m.height * 0.55));
  const def = clipOf(m, m.portrait.clip);
  views.forEach(([v, name], i) => {
    const x0 = 40 + i * cw;
    g.fillStyle = 'rgba(255,255,255,0.025)'; g.fillRect(x0, top, cw - 10, chh);
    drawCharacter(g, { characterId: id, frame: 0, localTime: m.portrait.t, clip: def.id, x: x0 + cw / 2 - 5, y: top + chh - 34, scale: sc, view: v, expression: m.portrait.expression, weapon: true, light: { preset: 'cinematic' } });
    label(g, name, x0 + 14, top + 30, 20, '#8d97c0');
  });
  // portrait + expressions
  const px = 1960, pz = 560;
  g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(px, top, pz, pz);
  const pc = makeCanvas(pz, pz); renderPortrait(pc, id, pz); g.drawImage(pc, px, top);
  label(g, 'PORTRAIT (1024×1024 asset)', px + 12, top + 28, 18, '#8d97c0');
  const exprs = m.expressions; const cs = 135;
  exprs.forEach((ex, i) => {
    const cx = px + (i % 4) * (cs + 6), cy = top + pz + 24 + Math.floor(i / 4) * (cs + 28);
    g.save(); g.beginPath(); g.rect(cx, cy, cs, cs); g.clip(); g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(cx, cy, cs, cs);
    const fc = m.clips.find((q) => q.id === 'gaze') && id === 'dullahan' ? 'gaze' : def.id;
    const base: CharacterProps = { characterId: id, frame: 0, localTime: fc === 'gaze' ? 1.7 : m.portrait.t, clip: fc, x: 0, y: 600, scale: 7.2, view: id === 'dullahan' ? 24 : 70, expression: ex, weapon: false, light: { preset: 'cinematic' }, shadow: false };
    const so = getSockets(base);
    const hp = so.eyes ?? so.headEyes ?? so.head;
    drawCharacter(g, { ...base, x: cx + cs / 2 - hp.screen.x, y: cy + cs / 2 + 600 - hp.screen.y });
    g.restore(); label(g, ex, cx + 2, cy + cs + 18, 15, '#9aa3c8');
  });
  // abilities strip
  const aw = 600, ay = 1070, ah = 330;
  m.abilities.forEach((ab, i) => {
    const ax = 40 + i * (aw + 20);
    g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip(); g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(ax, ay, aw, ah);
    const frame = Math.round(ab.duration * 0.52 * 30);
    drawCharacter(g, { characterId: id, frame, x: ax + aw * (id === 'dullahan' ? 0.4 : 0.38), y: ay + ah - 24, scale: ah / (m.height * 1.12), view: 38, ability: { id: ab.id, startFrame: 0 }, expression: undefined, weapon: true, light: { preset: 'cinematic' } });
    g.restore();
    label(g, ab.name, ax + 10, ay + 26, 22, '#f2f4ff'); label(g, 'proposed lore', ax + 10, ay + 48, 15, '#8d97c0');
  });
  // palette + weapon name
  m.palette.forEach((c, i) => { g.fillStyle = c; g.fillRect(1960 + i * 92, 1070, 84, 56); g.strokeStyle = 'rgba(255,255,255,0.2)'; g.strokeRect(1960 + i * 92, 1070, 84, 56); });
  label(g, 'PALETTE', 1960, 1150, 16, '#8d97c0'); label(g, `WEAPON: ${m.weapon.name}`, 1960, 1200, 22, '#cfd6ee');
  label(g, `${m.clips.length} animation clips · ${m.abilities.length} signature abilities · procedural / code-only`, 1960, 1240, 18, '#8d97c0');
  void rgba; void ({} as ViewName);
  return cv;
}
