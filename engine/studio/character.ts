// Character Asset Studio — public, framework-independent API.
// Every character package exports a CharacterModule. `drawCharacter(ctx, props)` is a pure function of its props
// (frame-driven, deterministic) so it can be dropped into Remotion (see assets/characters/*/integration-example.tsx).
import { P2, V3, View, proj, V, add, mul, sub } from './math3';
import { G, Light, LightConfig, RC, Scene, makeCanvas, makeRC, resolveLight, rgba, mix } from './paint';
import { HPose, Proportions, Sol, BONES } from './humanoid';
import { FaceParams, resolveFace } from './face';
import { clamp } from '../core/math';

export type WeaponState = 'drawn' | 'sheathed' | 'hidden';
export const VIEWS = { side: 0, threeQuarter: 52, front: 90, threeQuarterBack: 308, back: 270, sideLeft: 180 } as const;
export type ViewName = keyof typeof VIEWS;

export interface AbilityState { id: string; startFrame: number; params?: Record<string, number | string> }
export interface CharacterProps {
  characterId: string;
  frame: number; fps?: number; // composition frame + fps (default 30)
  clip?: string; clipStartFrame?: number; speed?: number; localTime?: number; timeOffset?: number; // animation selection / local time (s)
  x: number; y: number; scale?: number; // screen px of the ground anchor, studio px per unit (1 = native)
  view?: number | ViewName; facing?: 'right' | 'left'; // yaw (0 side/right, 90 front, 180 side/left, 270 back)
  elev?: number;
  expression?: string; weapon?: boolean | WeaponState; damage?: number; // damage 0..1
  ability?: AbilityState | null; light?: LightConfig; visible?: boolean; opacity?: number;
  rig?: boolean; shadow?: boolean; lineScale?: number; mountOverride?: boolean;
}
export interface ContactEvent { t: number; id: string }
export interface Clip {
  id: string; label: string; dur: number; loop: boolean; pose: (t: number) => HPose;
  horse?: (t: number) => any; mounted?: boolean; weapon?: boolean; contacts?: ContactEvent[]; trail?: [number, number]; // weapon-trail window (s)
  rootSpeed?: number; tags?: string[]; face?: string; // default expression suggestion
}
export interface Evaluated { pose: HPose; sol: Sol; horse?: any; extra?: any; time: number }
export interface SolveCtx { clip: Clip; t: number; weapon: WeaponState; damage: number; expr: string }

export interface BuildCtx {
  sc: Scene; rc: RC; ev: Evaluated; pose: HPose; sol: Sol; props: CharacterProps; time: number; clip: Clip; face: FaceParams; expr: string;
  weapon: WeaponState; damage: number; fx: { abilityId?: string; t: number; p: number; params: Record<string, any> };
  at: (dt: number) => Evaluated; // evaluate the same clip at another time (cloth/hair lag, trails, echoes)
  proj: (v: V3) => P2; frame: number;
}
export interface FxCtx {
  g: G; rc: RC; layer: 'back' | 'front'; t: number; p: number; dur: number; seed: number; params: Record<string, any>;
  ground: P2; scale: number; view: View; props: CharacterProps; ev: Evaluated; w: number; h: number; clip: Clip;
  sock: (name: string) => P2; sock3: (name: string) => V3; screen: (v: V3) => P2; at: (dt: number) => Evaluated;
  /** render a full copy of the character into a transparent offscreen canvas (echoes, clones, cavalry, fragments) */
  copy: (o?: CopyOpts) => any;
}
export interface CopyOpts { dt?: number; clip?: string; yaw?: number; scale?: number; dx?: number; dy?: number; tint?: string; tintAmt?: number; weapon?: boolean | WeaponState; expression?: string }
export interface AbilityDef {
  id: string; name: string; summary: string; clip: string; duration: number; tail?: number; lore: 'proposed' | 'approved';
  params: Record<string, number | string>; warp?: (t: number, params: Record<string, any>) => number; // ability time -> clip time
  draw: (c: FxCtx) => void; hideBody?: (p: number) => boolean; bodyFx?: (t: number, p: number) => { scale?: number; glow?: number; shake?: number };
}
export interface WeaponSpec { id: string; name: string; gripS: number; span: number; length: number }
export interface CharacterModule {
  id: string; name: string; role: 'hunter' | 'protector'; version: string; height: number; tagline: string;
  clips: Clip[]; abilities: AbilityDef[]; expressions: string[]; weapon: WeaponSpec; proportions: Proportions;
  shadow: { rx: number; rz: number }; faceCustom?: Record<string, Partial<FaceParams>>; defaultClip: string;
  solve: (pose: HPose, c: SolveCtx) => Evaluated;
  build: (c: BuildCtx) => void;
  sockets: (ev: Evaluated, props: CharacterProps) => Record<string, V3>;
  rigLines?: (ev: Evaluated) => [V3, V3][];
  portrait: { view: number; frame: { cx: number; cy: number; h: number }; clip: string; t: number; expression: string; weapon: boolean };
  palette: string[];
}

// ---------------------------------------------------------------- registry
const REG = new Map<string, CharacterModule>();
export const registerCharacter = (m: CharacterModule) => { REG.set(m.id, m); return m; };
export const getCharacter = (id: string) => REG.get(id);
export const listCharacters = () => [...REG.values()];

// ---------------------------------------------------------------- timing
export const clipOf = (m: CharacterModule, id?: string) => m.clips.find((c) => c.id === id) ?? m.clips.find((c) => c.id === m.defaultClip) ?? m.clips[0];
export function localClipTime(clip: Clip, seconds: number): number {
  if (clip.loop) return ((seconds % clip.dur) + clip.dur) % clip.dur;
  return clamp(seconds, 0, clip.dur);
}
export const resolveYaw = (p: CharacterProps): number => {
  const v = p.view ?? 'side';
  let y = typeof v === 'number' ? v : VIEWS[v];
  if (p.facing === 'left') y = 180 - y;
  return y;
};
export function resolveTiming(m: CharacterModule, p: CharacterProps) {
  const fps = p.fps ?? 30;
  const ab = p.ability;
  const def = ab ? m.abilities.find((a) => a.id === ab.id) : undefined;
  const at = ab ? (p.frame - ab.startFrame) / fps : -1;
  const params = def ? { ...def.params, ...(ab?.params ?? {}) } : {};
  const active = !!def && at >= 0 && at <= def.duration + (def.tail ?? 0.6);
  const abT = active ? at : -1;
  let clip = clipOf(m, p.clip);
  let secs: number;
  if (active && def && !p.clip) {
    clip = clipOf(m, def.clip);
    secs = (def.warp ? def.warp(abT, params) : abT) * (p.speed ?? 1);
  } else secs = p.localTime ?? ((p.frame - (p.clipStartFrame ?? 0)) / fps) * (p.speed ?? 1);
  secs += p.timeOffset ?? 0;
  return { clip, secs, t: localClipTime(clip, secs), def: active ? def : undefined, abT, params, fps };
}
export function weaponState(p: CharacterProps, clip: Clip): WeaponState {
  const w = p.weapon;
  if (w === undefined) return clip.weapon === false ? 'sheathed' : 'drawn';
  if (w === true) return 'drawn';
  if (w === false) return 'hidden';
  return w;
}
export function applyDamage(pose: HPose, d: number, t: number): HPose {
  if (d <= 0.02) return pose;
  const w = Math.sin(t * 2.2) * 0.4;
  return { ...pose, lean: pose.lean + 9 * d, hp: pose.hp + 12 * d, side: pose.side + 5 * d + w * d, py: pose.py - 0.035 * d, hipRoll: pose.hipRoll - 3 * d, eyes: pose.eyes - 0.1 * d, aux: pose.aux };
}
export function evaluateAt(m: CharacterModule, p: CharacterProps, clip: Clip, t: number, wState: WeaponState, damage: number, expr: string): Evaluated {
  const pose = applyDamage(clip.pose(t), damage, t);
  const ev = m.solve(pose, { clip, t, weapon: wState, damage, expr });
  ev.time = t;
  return ev;
}

// ---------------------------------------------------------------- sockets / contacts API
export function getSockets(p: CharacterProps): Record<string, { local: V3; screen: P2 }> {
  const m = getCharacter(p.characterId);
  if (!m) return {};
  const tm = resolveTiming(m, p);
  const ev = evaluateAt(m, p, tm.clip, tm.t, weaponState(p, tm.clip), p.damage ?? 0, p.expression ?? 'neutral');
  const view: View = { yaw: resolveYaw(p), elev: p.elev ?? 6, cx: p.x, cy: p.y, s: p.scale ?? 1 };
  const out: Record<string, { local: V3; screen: P2 }> = {};
  for (const [k, v] of Object.entries(m.sockets(ev, p))) out[k] = { local: v, screen: proj(v, view) };
  return out;
}
/** animation contact frames (foot plants, weapon contact, release) in composition frames relative to clip start */
export const getContactFrames = (characterId: string, clipId: string, fps = 30, speed = 1) =>
  (clipOf(getCharacter(characterId)!, clipId).contacts ?? []).map((c) => ({ id: c.id, frame: Math.round((c.t / speed) * fps) }));

// ---------------------------------------------------------------- drawing
const mixCol = mix;
export function tintCanvas(cv: any, color: string, amt: number) {
  const g = cv.getContext('2d') as G;
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(color, amt); g.fillRect(0, 0, cv.width, cv.height); g.restore();
  return cv;
}
export function drawCharacter(g: G, p: CharacterProps, internal: { noAbility?: boolean; sizeOf?: { w: number; h: number } } = {}) {
  const m = getCharacter(p.characterId);
  if (!m || p.visible === false) return;
  const op = p.opacity ?? 1;
  if (op <= 0.003) return;
  const cw = (g.canvas as any).width, ch = (g.canvas as any).height;
  if (op < 0.999) {
    const cv = makeCanvas(cw, ch);
    drawCharacter(cv.getContext('2d'), { ...p, opacity: 1 }, internal);
    g.save(); g.globalAlpha = op; g.drawImage(cv, 0, 0); g.restore();
    return;
  }
  const tm = resolveTiming(m, internal.noAbility ? { ...p, ability: null } : p);
  const wst = weaponState(p, tm.clip);
  const damage = p.damage ?? 0;
  const expr = p.expression ?? tm.clip.face ?? 'neutral';
  const light: Light = resolveLight(p.light);
  const view: View = { yaw: resolveYaw(p), elev: p.elev ?? 6, cx: p.x, cy: p.y, s: p.scale ?? 1 };
  const rc = makeRC(g, light, view, tm.secs, undefined, p.lineScale ?? 1);
  const ev = evaluateAt(m, p, tm.clip, tm.t, wst, damage, expr);
  const fps = tm.fps;
  const ab = tm.def;
  const abP = ab ? clamp(tm.abT / ab.duration) : 0;
  const bodyFx = ab?.bodyFx?.(tm.abT, abP) ?? {};
  const hide = ab?.hideBody?.(abP) ?? false;
  const atCache = new Map<number, Evaluated>();
  const at = (dt: number) => {
    const k = Math.round(dt * 1000);
    let e = atCache.get(k);
    if (!e) { const tt = tm.clip.loop ? localClipTime(tm.clip, tm.secs + dt) : clamp(tm.secs + dt, 0, tm.clip.dur); e = evaluateAt(m, p, tm.clip, tt, wst, damage, expr); atCache.set(k, e); }
    return e;
  };
  const sockets3 = m.sockets(ev, p);
  const screen = (v: V3) => proj(v, view);
  const fxBase = () => ({
    g, rc, t: tm.abT, p: abP, dur: ab?.duration ?? 1, seed: 7, params: tm.params, ground: { x: p.x, y: p.y }, scale: view.s, view, props: p, ev, w: cw, h: ch, clip: tm.clip,
    sock: (n: string) => screen(sockets3[n] ?? V(0, 100, 0)), sock3: (n: string) => sockets3[n] ?? V(0, 100, 0), screen, at,
    copy: (o: CopyOpts = {}) => {
      const cv = makeCanvas(cw, ch);
      const q: CharacterProps = {
        ...p, ability: null, opacity: 1, x: p.x + (o.dx ?? 0), y: p.y + (o.dy ?? 0), scale: (p.scale ?? 1) * (o.scale ?? 1), timeOffset: (p.timeOffset ?? 0) + (o.dt ?? 0),
        clip: o.clip ?? tm.clip.id, view: o.yaw ?? view.yaw, facing: undefined, weapon: o.weapon ?? p.weapon, expression: o.expression ?? p.expression, shadow: false, rig: false,
        localTime: o.clip ? undefined : tm.secs,
      };
      drawCharacter(cv.getContext('2d'), q, { noAbility: true });
      if (o.tint) tintCanvas(cv, o.tint, o.tintAmt ?? 0.6);
      return cv;
    },
  });
  // ground shadow
  if (p.shadow !== false) {
    g.save();
    const rx = m.shadow.rx * view.s, rz = m.shadow.rz * view.s;
    const ca = Math.cos(view.yaw * Math.PI / 180), sa = Math.sin(view.yaw * Math.PI / 180);
    const ex = Math.hypot(rx * ca, rz * sa) + 6 * view.s, ey = Math.max(6 * view.s, Math.hypot(rx * sa, rz * ca) * 0.16 + 5 * view.s);
    const grd = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, ex);
    grd.addColorStop(0, 'rgba(0,0,0,0.62)'); grd.addColorStop(0.6, 'rgba(0,0,0,0.3)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.translate(p.x, p.y); g.scale(1, ey / ex); g.translate(-p.x, -p.y);
    g.fillStyle = grd; g.beginPath(); g.arc(p.x, p.y, ex, 0, Math.PI * 2); g.fill(); g.restore();
  }
  if (ab && !internal.noAbility) ab.draw({ ...fxBase(), layer: 'back' });
  if (!hide) {
    const sc = new Scene();
    const face = resolveFace(expr, ev.pose, m.faceCustom);
    m.build({ sc, rc, ev, pose: ev.pose, sol: ev.sol, props: p, time: tm.secs, clip: tm.clip, face, expr, weapon: wst, damage, fx: { abilityId: ab?.id, t: tm.abT, p: abP, params: { ...tm.params, ...bodyFx } }, at, proj: screen, frame: p.frame });
    sc.flush();
  }
  if (ab && !internal.noAbility) ab.draw({ ...fxBase(), layer: 'front' });
  if (p.rig) drawRig(g, m, ev, view);
  void fps; void mixCol; void add; void mul; void sub;
}
export function drawRig(g: G, m: CharacterModule, ev: Evaluated, view: View) {
  g.save(); g.lineCap = 'round';
  const bones: [V3, V3][] = m.rigLines ? m.rigLines(ev) : BONES.filter(([a, b]) => ev.sol.j[a] && ev.sol.j[b]).map(([a, b]) => [ev.sol.j[a], ev.sol.j[b]] as [V3, V3]);
  g.strokeStyle = 'rgba(80,255,190,0.95)'; g.lineWidth = 2.2;
  for (const [a, b] of bones) { const A = proj(a, view), B = proj(b, view); g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.stroke(); }
  g.fillStyle = '#ffe36a';
  for (const [a, b] of bones) for (const q of [a, b]) { const P = proj(q, view); g.beginPath(); g.arc(P.x, P.y, 3, 0, 7); g.fill(); void b; }
  const so = m.sockets(ev, { characterId: m.id, frame: 0, x: 0, y: 0 });
  g.fillStyle = '#ff5ea8';
  for (const q of Object.values(so)) { const P = proj(q, view); g.beginPath(); g.moveTo(P.x, P.y - 5); g.lineTo(P.x + 5, P.y); g.lineTo(P.x, P.y + 5); g.lineTo(P.x - 5, P.y); g.fill(); }
  g.restore();
}
