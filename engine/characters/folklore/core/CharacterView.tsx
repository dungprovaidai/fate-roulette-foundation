// Public, composition-ready renderer. Pure function of props (deterministic, frame-driven).
// <Character/> returns an SVG <g> (ground anchor at x,y) so it can be dropped into any SVG/Remotion composition.
import React from 'react';
import { V3, clamp, hash, sub, add, mul, ap, wrap } from './math';
import { Cam, Lighting, LIGHTING, Scene, Capsule } from './scene';
import { Clip, Pose, Skel, blendPose, skelBones, solve } from './humanoid';
import { CharacterDef, CharacterProps, DrawCtx, ExprId, FACE0, Face, Sockets, VfxCtx } from './types';
import { getCharacter } from '../registry';

export const resolveLighting = (l?: string | Lighting): Lighting => (typeof l === 'object' ? l : LIGHTING[l ?? 'cinematic'] ?? LIGHTING.cinematic);

export interface Evaluated {
  def: CharacterDef; clip: Clip; localTime: number; pose: Pose; sk: Skel; face: Face; blink: number;
  weapon: 'drawn' | 'sheathed' | 'none'; abilityU: number; abilityId: string | null; abilityFrames: number;
  poseAt: (t: number) => Pose; time: number; vel: V3; contacts: Clip['contacts'];
  sockets3: Record<string, V3>; weaponSockets3: Record<string, V3>;
}

export function evaluateCharacter(p: CharacterProps): Evaluated {
  const def = getCharacter(p.id);
  const speed = p.speed ?? 1;
  const ab = p.ability ? def.abilities[p.ability.id] : null;
  const time = p.time ?? ((p.frame ?? 0) - (p.startFrame ?? 0)) * speed;
  const clip = def.clips[ab ? ab.clip : p.clip ?? def.defaultClip] ?? def.clips[def.defaultClip];
  const tt = ab && p.ability ? p.ability.time * speed : time;
  const lt0 = clip.loop ? wrap(tt, clip.dur) : clamp(tt, 0, clip.dur);
  const weapon = p.weapon ?? ab?.weapon ?? (clip.weaponAt ? clip.weaponAt(lt0) : clip.weapon) ?? def.defaultWeapon;
  const expr = p.expression ?? 'neutral';
  const ed = def.expressions[expr];
  const dmg = clamp(p.damage ?? 0);
  const seed = def.meta.id.length;
  const prev = p.fromClip && def.clips[p.fromClip.clip] ? def.clips[p.fromClip.clip] : null;

  const clipPose = (cl: Clip, t: number) => cl.pose(cl.loop ? wrap(t, cl.dur) : clamp(t, 0, cl.dur));
  const poseAt = (t: number): Pose => {
    let q = clipPose(clip, t);
    if (prev && p.fromClip && p.fromClip.blend > 0) q = blendPose(q, clipPose(prev, p.fromClip.time + (t - tt)), clamp(p.fromClip.blend));
    q = { ...q };
    // ambient breathing layer
    const br = Math.sin(t * def.breath.rate);
    q.bend += br * def.breath.amp; q.hp += Math.sin(t * def.breath.rate + 0.8) * def.breath.amp * 0.35; q.ry += br * def.breath.amp * 0.12;
    // damage layer: posture collapse, limp, tremor
    if (dmg > 0) {
      q.lean += dmg * 6; q.hp += dmg * 10; q.ry -= dmg * 4; q.hr += dmg * 5 * Math.sin(t * 0.05 + 1); q.twist += dmg * 4; q.bend += dmg * 7;
      q.lhc += dmg * 0.2;
    }
    if (ed?.pose) for (const k in ed.pose) (q as Record<string, number>)[k] += (ed.pose as Record<string, number>)[k] ?? 0;
    return q;
  };
  const pose = poseAt(tt);
  const sk = solve(pose, def.dims, weapon, def.weaponRig);
  // face: neutral base + expression + damage strain
  const nb = def.expressions.neutral.face;
  const face: Face = { ...FACE0, ...nb, ...(expr === 'neutral' ? {} : ed.face) };
  face.strain = clamp(face.strain + dmg * 0.7);
  face.brow += dmg * 0.25;
  // deterministic blink
  const k = Math.floor(tt / 104);
  const bs = 24 + hash(k * 3.7 + seed) * 60;
  const bd = tt - k * 104 - bs;
  const blink = bd > 0 && bd < 6 ? Math.sin((Math.PI * bd) / 6) : 0;
  const sp = typeof clip.speed === 'function' ? clip.speed(clip.loop ? wrap(tt, clip.dur) : clamp(tt, 0, clip.dur)) : clip.speed;
  const vel = ap(sk.B, [0, 0, sp * speed]);
  return {
    def, clip, localTime: tt, pose, sk, face, blink, weapon, abilityU: ab && p.ability ? clamp(p.ability.time / ab.dur) : 0,
    abilityId: ab ? ab.id : null, abilityFrames: p.ability?.time ?? 0, poseAt, time: tt, vel, contacts: clip.contacts,
    sockets3: def.sockets(sk), weaponSockets3: def.weaponSockets ? def.weaponSockets(sk) : {},
  };
}

function capsules(sk: Skel): DrawCtx['caps'] {
  const D = sk.D;
  const th = D.hipW * 0.95, sh = D.hipW * 0.68, ar = D.shW * 0.22, tr = D.shW * 0.78;
  const torso: Capsule[] = [{ a: sk.hips, b: sk.top, r: tr }, { a: sk.hipL, b: sk.hipR, r: th }];
  const legs: Capsule[] = [
    { a: sk.hipL, b: sk.knL, r: th }, { a: sk.knL, b: sk.anL, r: sh }, { a: sk.hipR, b: sk.knR, r: th }, { a: sk.knR, b: sk.anR, r: sh },
  ];
  const arms: Capsule[] = [
    { a: sk.shL, b: sk.elL, r: ar }, { a: sk.elL, b: sk.wrL, r: ar * 0.9 }, { a: sk.shR, b: sk.elR, r: ar }, { a: sk.elR, b: sk.wrR, r: ar * 0.9 },
  ];
  const head: Capsule[] = [{ a: sk.neck, b: sk.head, r: D.shW * 0.82 }];
  return { torso, legs, arms, head, all: [...torso, ...arms, ...head] };
}

const hexRgb = (h: string) => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255); };

interface Built { nodes: React.ReactNode[]; ev: Evaluated; sock: Sockets; cam: Cam; L: Lighting }
function buildScene(p: CharacterProps, timeShift = 0): Built {
  const ev0 = evaluateCharacter(p);
  const def = ev0.def;
  const ev = timeShift ? evaluateCharacter({ ...p, time: ev0.time - timeShift, ability: p.ability ? { ...p.ability, time: p.ability.time - timeShift } : null, fromClip: null, expression: p.expression }) : ev0;
  const L = resolveLighting(p.lighting);
  const cam = new Cam(p.view ?? 20, p.pitch ?? 5);
  const uid = (p.uid ?? def.meta.id) + (timeShift ? 'e' + timeShift : '');
  const sc = new Scene(cam, L, uid);
  const memo = new Map<number, Skel>();
  const past = (lag: number) => {
    let s = memo.get(lag);
    if (!s) { s = solve(ev.poseAt(ev.time - lag), def.dims, ev.weapon, def.weaponRig); memo.set(lag, s); }
    return s;
  };
  const ctx: DrawCtx = {
    sc, cam, L, sk: ev.sk, pose: ev.pose, face: ev.face, t: ev.time, seed: def.meta.id.length, past, vel: ev.vel, weapon: ev.weapon,
    damage: clamp(p.damage ?? 0), expr: (p.expression ?? 'neutral') as ExprId, wind: ev.pose.wind, caps: capsules(ev.sk),
    abilityU: ev.abilityU, abilityId: ev.abilityId, blink: ev.blink,
  };
  def.draw(ctx);
  const sock: Sockets = {};
  const s3 = { ...ev.sockets3, ...ev.weaponSockets3 };
  for (const k in s3) { const q = cam.p(s3[k]); sock[k] = { x: q[0], y: q[1], d: q[2] }; }
  return { nodes: sc.render(), ev, sock, cam, L };
}

/** Evaluate sockets, contacts and ground anchors without rendering (for compositions & hit timing). */
export function getCharacterState(p: CharacterProps) {
  const ev = evaluateCharacter(p);
  const cam = new Cam(p.view ?? 20, p.pitch ?? 5);
  const screen: Sockets = {};
  const all = { ...ev.sockets3, ...ev.weaponSockets3 };
  for (const k in all) { const q = cam.p(all[k]); screen[k] = { x: q[0], y: q[1], d: q[2] }; }
  return {
    pose: ev.pose, sockets: all, screen, contacts: ev.contacts, localTime: ev.localTime, clipDuration: ev.clip.dur, loop: ev.clip.loop,
    groundAnchors: { root: ev.sk.root, footL: ev.sk.toeL, footR: ev.sk.toeR, heelL: ev.sk.heelL, heelR: ev.sk.heelR },
    weapon: ev.sk.weapon,
  };
}

const tintMatrix = (t: string) => { const [r, g, b] = hexRgb(t); return `0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 1 0`; };

export const Character: React.FC<CharacterProps> = (p) => {
  if (p.visible === false) return null;
  const def = getCharacter(p.id);
  const { nodes, ev, sock, cam, L } = buildScene(p);
  const x = p.x ?? 0, y = p.y ?? 0, s = p.scale ?? 1;
  const ab = p.ability ? def.abilities[p.ability.id] : null;
  const uid = p.uid ?? def.meta.id;
  const vctx: VfxCtx | null = ab && p.ability ? {
    u: clamp(p.ability.time / ab.dur), f: p.ability.time, dur: ab.dur, sock: { ...sock, ground: { x: 0, y: 0, d: 0 } }, L, cam, uid, seed: def.meta.id.length,
    yaw: p.view ?? 20, groundSquash: Math.max(0.12, Math.sin((p.pitch ?? 5) * Math.PI / 180) * 2.4 + 0.16),
  } : null;
  const aAlpha = ab && vctx ? (ab.alpha ? ab.alpha(vctx.u) : 1) : 1;
  const heightAbove = ev.sk.hips[1] - (def.dims.thigh + def.dims.shin + def.dims.ankle) * 0.985;
  const shadowS = clamp(1 - Math.max(0, heightAbove) / 220, 0.25, 1);
  const rp = cam.p(ev.sk.root);
  const R = def.meta.height * 0.2;
  const echoes = ab?.echoes && p.ability ? ab.echoes.map((e, i) => {
    const b = buildScene({ ...p, showRig: false }, e.lag);
    return (
      <g key={'e' + i} opacity={e.alpha * aAlpha} filter={`url(#${uid}-tint${i})`}>
        <defs><filter id={`${uid}-tint${i}`} x="-20%" y="-20%" width="140%" height="140%"><feColorMatrix type="matrix" values={tintMatrix(e.tint)} /></filter></defs>
        {b.nodes}
      </g>
    );
  }) : null;
  const cutId = `${uid}-cut`;
  const dirSign = Math.sin((p.view ?? 20) * Math.PI / 180) >= 0 ? 1 : -1;
  const off = ab && vctx && ab.offset ? ab.offset(vctx.u, dirSign) : { x: 0, y: 0 };
  const rig = p.showRig ? (
    <g stroke="#59ffc4" strokeWidth={1.6} fill="#59ffc4" opacity={0.9}>
      {skelBones(ev.sk).map((b, i) => { const a = cam.p(b[0]), c = cam.p(b[1]); return <line key={i} x1={a[0]} y1={a[1]} x2={c[0]} y2={c[1]} />; })}
      {Object.entries(sock).map(([k, v]) => <circle key={k} cx={v.x} cy={v.y} r={2.6} fill="#ff4fa3" stroke="none" />)}
    </g>
  ) : null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={(p.opacity ?? 1) * ev.pose.alpha * aAlpha}>
      {p.groundShadow !== false && (
        <g>
          <ellipse cx={rp[0]} cy={rp[1] + 2} rx={R * 1.05 * shadowS} ry={R * 0.19 * shadowS} fill="#000" opacity={0.28 * shadowS} />
          <ellipse cx={rp[0]} cy={rp[1] + 2} rx={R * 0.62 * shadowS} ry={R * 0.11 * shadowS} fill="#000" opacity={0.4 * shadowS} />
        </g>
      )}
      {vctx && ab?.behind && ab.behind(vctx)}
      <g transform={`translate(${off.x} ${off.y})`}>
        {echoes}
        {ev.pose.cut > 0.5 && <defs><clipPath id={cutId}><rect x={-1400} y={-2400} width={2800} height={2400 + 3} /></clipPath></defs>}
        <g clipPath={ev.pose.cut > 0.5 ? `url(#${cutId})` : undefined}>{nodes}</g>
      </g>
      {vctx && ab?.front && ab.front(vctx)}
      {rig}
    </g>
  );
};

/** Standalone SVG wrapper with sane framing (used by preview, portrait & design-sheet renderers). */
export const CharacterSvg: React.FC<CharacterProps & { width?: number; height?: number; viewBox?: string; bg?: string }> = ({ width = 600, height = 800, viewBox, bg, ...p }) => {
  const def = getCharacter(p.id);
  const h = def.meta.height;
  return (
    <svg width={width} height={height} viewBox={viewBox ?? `${-h * 0.5} ${-h * 1.12} ${h} ${h * 1.2}`} xmlns="http://www.w3.org/2000/svg">
      {bg && <rect x={-5000} y={-5000} width={10000} height={10000} fill={bg} />}
      <Character {...p} />
    </svg>
  );
};

/** Square portrait framing derived from the character's own model. Transparent background, no text. */
export function portraitViewBox(p: CharacterProps, focus?: 'face' | 'bust' | 'full'): string {
  const def = getCharacter(p.id);
  const f = focus ?? def.portrait.focus;
  const cam = new Cam(p.view ?? def.portrait.view, p.pitch ?? 5);
  const ev = evaluateCharacter(p);
  const h = cam.p(ev.sk.head);
  const H = def.meta.height;
  if (f === 'full') return `${-H * 0.62} ${-H * 1.08} ${H * 1.24} ${H * 1.24}`;
  const half = f === 'face' ? H * 0.1 : H * 0.24;
  const cy = f === 'face' ? h[1] + half * 0.12 : h[1] + half * 0.3;
  return `${h[0] - half} ${cy - half} ${half * 2} ${half * 2}`;
}
export const CharacterPortrait: React.FC<{ id: CharacterProps['id']; size?: number; lighting?: string; focus?: 'face' | 'bust' | 'full'; expression?: ExprId; uid?: string }> = ({ id, size = 256, lighting, focus, expression, uid }) => {
  const def = getCharacter(id);
  const pr = def.portrait;
  const props: CharacterProps = { id, clip: pr.clip, time: pr.time, view: pr.view, expression: expression ?? pr.expr, lighting: lighting ?? pr.lighting, groundShadow: false, uid: uid ?? `${id}-pt` };
  return (
    <svg width={size} height={size} viewBox={portraitViewBox(props, focus)} xmlns="http://www.w3.org/2000/svg">
      <Character {...props} />
    </svg>
  );
};
export { sub, add, mul };
