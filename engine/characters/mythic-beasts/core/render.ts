// Pure rendering API (no React, no Remotion, no DOM): props -> SVG string / state. Frame-driven & deterministic.
import { LIGHTS, LightCfg, Scene } from './scene';
import { solve } from './solver';
import { blend } from './pose';
import type { Pose } from './pose';
import type { AbilityDef, BuildCtx, CharacterDef, CharacterProps, CharacterState, FacingInput, Socket } from './types';
import type { V3 } from './math3';
import { rng } from '../../../core/math';

export const resolveAz = (f: FacingInput | undefined): number => {
  if (typeof f === 'number') return f;
  switch (f) {
    case 'front': return 0; case 'threeQuarter': return 40; case 'right': return 90; case 'back': return 180; case 'left': return 270;
    default: return 40;
  }
};
export const resolveLight = (l: CharacterProps['lighting']): LightCfg => (typeof l === 'object' && l ? l : LIGHTS[(l as string) ?? 'cinematic'] ?? LIGHTS.cinematic);
const wrapF = (f: number, n: number) => ((f % n) + n) % n;

export interface Evaluated {
  clipId: string; f: number; pose: Pose; drag: V3; ab: BuildCtx['ab']; abDef: AbilityDef | null; alpha: number;
}
export function evaluate(def: CharacterDef, pr: CharacterProps): Evaluated {
  const speed = pr.speed ?? 1;
  let clipId = pr.clip ?? def.defaultClip;
  let local = pr.localTime ?? (pr.frame - (pr.clipStartFrame ?? 0)) * speed;
  let ab: BuildCtx['ab'] = null, abDef: AbilityDef | null = null;
  if (pr.ability) {
    const a = def.abilities.find((x) => x.id === pr.ability!.id);
    const lf = (pr.frame - pr.ability.startFrame) * speed;
    if (a && lf >= 0 && lf <= a.frames) {
      abDef = a; clipId = a.clip; local = lf;
      ab = { id: a.id, ap: lf / a.frames, f: lf, k: pr.ability.intensity ?? 1, target: pr.ability.target };
    }
  }
  const clip = def.clips.find((c) => c.id === clipId) ?? def.clips.find((c) => c.id === def.defaultClip)!;
  const lf = clip.loop ? wrapF(local, clip.frames) : Math.max(0, Math.min(clip.frames, local));
  const at = (ff: number) => ({ ...def.rest, ...clip.pose(clip.loop ? wrapF(ff, clip.frames) : Math.max(0, Math.min(clip.frames, ff))) });
  let pose = at(lf);
  const prev = at(lf - 2);
  const ex = pr.expression && def.expressions[pr.expression];
  if (ex) pose = { ...pose, ...ex };
  const dmg = pr.damage ?? 0;
  if (dmg > 0) pose = blend(pose, { ...pose, bend: pose.bend + 10, hp: pose.hp + 8, py: pose.py - 5, rsh: (pose.rsh ?? 0) - 4, lsh: (pose.lsh ?? 0) + 3, eye: Math.min(pose.eye, 0.8) }, dmg);
  if (abDef?.pose) pose = abDef.pose(ab!.ap, pose);
  const gs = clip.groundSpeed ?? 0;
  const cl = (v: number) => Math.max(-4.5, Math.min(4.5, v));
  const drag: V3 = [cl((prev.px - pose.px) * 1.4 - gs * 0.9), cl((prev.py - pose.py) * 1.4 + (prev.bend - pose.bend) * 0.05), cl((prev.pz - pose.pz) * 1.4)];
  const alpha = abDef?.bodyAlpha && ab ? abDef.bodyAlpha(ab.ap) : 1;
  return { clipId: clip.id, f: lf, pose, drag, ab, abDef, alpha };
}

function makeCtx(def: CharacterDef, pr: CharacterProps, ev: Evaluated, S: Scene, tOff = 0): BuildCtx {
  const t = pr.frame * (pr.speed ?? 1) + tOff;
  return {
    S, sk: solve(def.prop, ev.pose, t), p: ev.pose, f: ev.f, t, weapon: pr.weapon ?? 'drawn', damage: pr.damage ?? 0, drag: ev.drag, ab: ev.ab,
    P: def.prop, expr: pr.expression ?? 'neutral', clip: ev.clipId,
  };
}
const sock = (S: Scene, w: V3): Socket => { const q = S.P(w); return { world: w, screen: { x: q.x, y: q.y } }; };

function allSockets(def: CharacterDef, c: BuildCtx): Record<string, V3> {
  const g: Record<string, V3> = {
    root: [c.sk.root[0], 0, c.sk.root[2]], head: c.sk.headC, chest: c.sk.chest.o, pelvis: c.sk.pelvis.o,
    hand_l: c.sk.arm.l.w, hand_r: c.sk.arm.r.w, weapon_grip: c.sk.weapon.o, shoulder_l: c.sk.arm.l.s, shoulder_r: c.sk.arm.r.s,
  };
  if (c.sk.leg) { g.foot_l = c.sk.leg.l.ball; g.foot_r = c.sk.leg.r.ball; g.ground_l = [c.sk.leg.l.ball[0], 0, c.sk.leg.l.ball[2]]; g.ground_r = [c.sk.leg.r.ball[0], 0, c.sk.leg.r.ball[2]]; }
  return { ...g, ...def.sockets(c) };
}

/** One instance as an SVG string in character-local screen space (origin = ground anchor, y down). */
function instance(def: CharacterDef, pr: CharacterProps, ev: Evaluated, uid: string, tOff = 0): { svg: string; S: Scene; ctx: BuildCtx } {
  const S = new Scene(resolveAz(pr.facing), resolveLight(pr.lighting), uid, pr.elevation ?? 12);
  const ctx = makeCtx(def, pr, ev, S, tOff);
  if (pr.groundShadow !== false) {
    const r = def.meta.heightPx * 0.2;
    const c = S.P([ctx.sk.root[0], 0, ctx.sk.root[2]]);
    const gid = S.id('s');
    S.defs.push(`<radialGradient id="${gid}"><stop offset="0" stop-color="#05060f" stop-opacity=".62"/><stop offset=".7" stop-color="#05060f" stop-opacity=".25"/><stop offset="1" stop-color="#05060f" stop-opacity="0"/></radialGradient>`);
    S.add(-1e5, `<ellipse cx="${c.x}" cy="${c.y}" rx="${r * 1.35}" ry="${r * 0.3}" fill="url(#${gid})"/>`);
  }
  def.build(ctx);
  if (ev.abDef && ev.ab) {
    const base = { ...ctx, ap: ev.ab.ap, k: ev.ab.k, target: ev.ab.target ? ([ev.ab.target.x, 0, 0] as V3) : ([def.meta.heightPx * 0.9, 0, 0] as V3) };
    ev.abDef.vfx({ ...base, side: 'back' });
    ev.abDef.vfx({ ...base, side: 'front' });
  }
  if (pr.rig) rigOverlay(S, ctx, allSockets(def, ctx));
  return { svg: S.svg(), S, ctx };
}

function rigOverlay(S: Scene, c: BuildCtx, socks: Record<string, V3>) {
  const sk = c.sk;
  const L = (pts: V3[], col: string) => S.line(pts, col, 2.2, 1e5, 0.95);
  L([sk.pelvis.o, sk.spine.o, sk.chest.o, sk.neckF.o, sk.head.o], '#00ffd0');
  for (const k of ['l', 'r'] as const) {
    const a = sk.arm[k];
    L([a.s, a.e, a.w, a.tip], k === 'l' ? '#ffd84a' : '#ff7a4a');
    if (sk.leg) { const g = sk.leg[k]; L([g.hip, g.knee, g.hock, g.ball, g.toe], k === 'l' ? '#7aa7ff' : '#c77aff'); }
  }
  if (sk.tail.length) L(sk.tail, '#9cff6a');
  for (const [, w] of Object.entries(socks)) { const q = S.P(w); S.add(1e5 + 1, `<circle cx="${q.x}" cy="${q.y}" r="3.2" fill="#fff" stroke="#e0246b" stroke-width="1.6"/>`); }
  for (const j of [sk.pelvis.o, sk.spine.o, sk.chest.o, sk.neckF.o, sk.head.o]) { const q = S.P(j); S.add(1e5 + 1, `<circle cx="${q.x}" cy="${q.y}" r="3.6" fill="#00ffd0" stroke="#003"/>`); }
}

/** Render a character as an SVG <g> string. Compose it inside any <svg>. */
export function renderCharacter(def: CharacterDef, pr: CharacterProps): string {
  if (pr.visible === false) return '';
  const ev = evaluate(def, pr);
  const uid = (pr.uid ?? def.meta.id.replace(/[^a-z]/g, '')) + 'm';
  const main = instance(def, pr, ev, uid);
  const parts: { z: number; s: string }[] = [];
  const insts = ev.abDef?.instances && ev.ab ? ev.abDef.instances(ev.ab.ap, ev.ab.f) : [];
  insts.forEach((it, i) => {
    const e2 = evaluate(def, { ...pr, frame: pr.frame - it.dt, ability: pr.ability ? { ...pr.ability, startFrame: pr.ability.startFrame } : null });
    const o = instance(def, { ...pr, frame: pr.frame - it.dt }, { ...e2, ab: null, abDef: null }, `${uid}c${i}`, it.dt * 0.3);
    const off = main.S.P([it.dx, 0, it.dz]);
    const o0 = main.S.P([0, 0, 0]);
    parts.push({ z: off.z, s: `<g transform="translate(${off.x - o0.x} ${off.y - o0.y})${it.scale ? ` scale(${it.scale})` : ''}" opacity="${it.alpha}">${o.svg}</g>` });
  });
  parts.push({ z: 0, s: `<g${ev.alpha < 1 ? ` opacity="${ev.alpha}"` : ''}>${main.svg}</g>` });
  parts.sort((a, b) => a.z - b.z);
  const pos = pr.position ?? { x: 0, y: 0 };
  const op = (pr.opacity ?? 1);
  return `<g transform="translate(${pos.x} ${pos.y}) scale(${pr.scale ?? 1})"${op < 1 ? ` opacity="${op}"` : ''}>${parts.map((p) => p.s).join('')}</g>`;
}

/** Deterministic sockets, ground anchors and contact flags for the same props. */
export function characterState(def: CharacterDef, pr: CharacterProps): CharacterState {
  const ev = evaluate(def, pr);
  const S = new Scene(resolveAz(pr.facing), resolveLight(pr.lighting), 'st', pr.elevation ?? 12);
  const ctx = makeCtx(def, pr, ev, S);
  const socks = allSockets(def, ctx);
  const sockets: Record<string, Socket> = {};
  for (const [k, w] of Object.entries(socks)) sockets[k] = sock(S, w);
  const clip = def.clips.find((c) => c.id === ev.clipId)!;
  const pos = pr.position ?? { x: 0, y: 0 }, sc = pr.scale ?? 1;
  for (const k of Object.keys(sockets)) sockets[k].screen = { x: pos.x + sockets[k].screen.x * sc, y: pos.y + sockets[k].screen.y * sc };
  const ga = (k: 'l' | 'r') => {
    const l = ctx.sk.leg?.[k]; if (!l) return null;
    const q = S.P([l.ball[0], 0, l.ball[2]]);
    return { x: pos.x + q.x * sc, y: pos.y + q.y * sc, grounded: l.grounded };
  };
  return {
    clip: ev.clipId, localFrame: ev.f, azimuth: resolveAz(pr.facing), sockets,
    groundAnchors: { l: ga('l'), r: ga('r') },
    contacts: (clip.contacts ?? []).map((c) => ({ ...c, active: Math.abs(c.frame - ev.f) <= 1.5 })),
    weaponContact: sockets.weapon_tip ?? null, pose: ev.pose,
  };
}

/** Square portrait / close-up from the real model: framed on the head socket. */
export function renderPortraitSvg(def: CharacterDef, o: { size?: number; zoom?: number; expression?: string; frame?: number; az?: number; transparent?: boolean; lighting?: CharacterProps['lighting']; weapon?: CharacterProps['weapon']; dy?: number } = {}): string {
  const px = o.size ?? 1024;
  const pr: CharacterProps = { frame: o.frame ?? 14, clip: def.defaultClip, facing: o.az ?? def.portrait.az, expression: o.expression ?? 'neutral', lighting: o.lighting ?? 'cinematic', weapon: o.weapon ?? 'none', groundShadow: false, uid: 'pt' };
  const ev = evaluate(def, pr);
  const probe = new Scene(resolveAz(pr.facing), resolveLight(pr.lighting), 'pp', 12);
  const ctx = makeCtx(def, pr, ev, probe);
  const w = allSockets(def, ctx)[def.portrait.socket];
  const q = probe.P(w);
  const size = def.portrait.size / (o.zoom ?? 1);
  const k = px / size;
  const cx = q.x + (def.portrait.dx ?? 0), cy = q.y + (o.dy ?? def.portrait.dy ?? 0);
  const g = renderCharacter(def, pr);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}">${o.transparent === false ? `<rect width="${px}" height="${px}" fill="#10121f"/>` : ''}<g transform="translate(${px / 2} ${px / 2}) scale(${k}) translate(${-cx} ${-cy})">${g}</g></svg>`;
}

/** Turnaround + expression strip, drawn by the real model. No text. */
export function renderDesignSheetSvg(def: CharacterDef): string {
  const W = 2400, H = 1500;
  const views = [0, 40, 90, 180];
  const h = def.stage.height;
  const k = 760 / h;
  let body = '';
  views.forEach((az, i) => {
    const cx = 330 + i * 580;
    body += `<g transform="translate(${cx} 960) scale(${k}) translate(0 ${-def.stage.centerY * 0 })">${renderCharacter(def, { frame: 10, clip: def.defaultClip, facing: az, lighting: 'cinematic', weapon: 'drawn', uid: `ds${i}` })}</g>`;
  });
  const exprs = Object.keys(def.expressions);
  const n = exprs.length;
  const cw = W / n;
  const faces = exprs.map((e, i) => {
    const sv = renderPortraitSvg(def, { size: 300, zoom: 1.9, expression: e, az: 22, transparent: true, dy: 0, weapon: 'none' }).replace(/<svg[^>]*>/, '').replace('</svg>', '');
    return `<g transform="translate(${i * cw + (cw - 300) / 2} 1130)"><rect width="300" height="300" rx="18" fill="#0c0e1c" stroke="#2a2f55" stroke-width="3"/><clipPath id="fc${i}"><rect width="300" height="300" rx="18"/></clipPath><g clip-path="url(#fc${i})">${sv}</g></g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><radialGradient id="bgd" cx=".5" cy=".35" r=".9"><stop offset="0" stop-color="#262a4a"/><stop offset="1" stop-color="#080914"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#bgd)"/><rect x="40" y="40" width="${W - 80}" height="1030" rx="24" fill="none" stroke="#2a2f55" stroke-width="3"/>${body}${faces}</svg>`;
}

/** Deterministic seeded helper for VFX */
export const seeded = (seed: number) => rng(seed >>> 0);
