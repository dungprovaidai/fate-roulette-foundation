import React, { type ReactNode } from 'react';
import { add, clamp, f2, hash, mod, mul, rot, type V3 } from '../core/math';
import type { AbilityRuntime, CharacterDef, CharacterProps, Clip, DrawCtx, ExpressionId, Face, J, Layer, Pose } from '../core/types';
import { NEUTRAL_FACE } from '../core/types';
import { evalClip, makeRest } from '../motion/clips';
import { solveRig } from '../rig/humanoid';
import { Defs, makeLight } from '../render/paint';

const registry = new Map<string, CharacterDef>();
export function registerCharacter(def: CharacterDef) { registry.set(def.id, def); return def; }
export function getCharacterDef(id: string): CharacterDef {
  const d = registry.get(id);
  if (!d) throw new Error(`Unknown character "${id}". Registered: ${[...registry.keys()].join(', ')}`);
  return d;
}
export const listCharacterDefs = () => [...registry.values()];

const restCache = new WeakMap<CharacterDef, Pose>();
const restOf = (def: CharacterDef) => { let r = restCache.get(def); if (!r) { r = makeRest(def.rest); restCache.set(def, r); } return r; };

const HIST = 6;
const LAG = 0.05;

export interface ResolvedState {
  def: CharacterDef; clip: Clip; t: number; pose: Pose; rig: ReturnType<typeof solveRig>; hist: ReturnType<typeof solveRig>[];
  face: Face; blink: number; ability: AbilityRuntime | null; equip: 'none' | 'primary' | 'secondary'; speedDrag: number; yaw: number;
  sockets: Record<string, J>; expression: ExpressionId; contact: string | null;
}

function poseAt(def: CharacterDef, clip: Clip, t: number, damage: number): Pose {
  const p = evalClip(clip, Math.max(0, t), restOf(def));
  if (damage > 0) {
    p.crouch += damage * 5; p.lean += damage * 0.1; p.chestLean += damage * 0.12; p.headPitch += damage * 0.1;
    p.headRoll += damage * 0.05; p.rhy -= damage * 0.04; p.lhy -= damage * 0.04;
  }
  return p;
}

export function resolve(props: CharacterProps): ResolvedState {
  const def = getCharacterDef(props.id);
  const fps = props.fps ?? 30;
  const speed = props.speed ?? 1;
  const frame = props.frame ?? 0;
  let clip = def.clips[props.clip || def.defaultClip] || def.clips[def.defaultClip];
  let t = Math.max(0, ((frame - (props.clipStartFrame ?? 0)) / fps) * speed);
  let ability: AbilityRuntime | null = null;
  if (props.ability) {
    const ad = def.abilities[props.ability.id];
    if (ad) {
      const ta = ((frame - props.ability.startFrame) / fps) * speed;
      if (ta >= 0 && ta <= ad.dur + 0.001) {
        ability = { def: ad, p: clamp(ta / ad.dur, 0, 1), t: ta, intensity: props.ability.intensity ?? 1, aim: props.ability.aim ?? 0 };
        clip = def.clips[ad.clip] || clip;
        t = ta;
      }
    }
  }
  const damage = clamp(props.damage ?? 0, 0, 1);
  const yawDeg = props.yaw ?? 0;
  const yaw = (yawDeg * Math.PI) / 180;
  const pose = poseAt(def, clip, t, damage);
  const rig = solveRig(def.P, pose, yaw);
  const hist = [rig];
  for (let k = 1; k <= HIST; k++) hist.push(solveRig(def.P, poseAt(def, clip, t - k * LAG, damage), yaw));

  // expression
  let expression: ExpressionId = 'neutral';
  const auto = !props.expression || props.expression === 'auto';
  if (!auto) expression = props.expression as ExpressionId;
  else expression = clip.expr || 'neutral';
  const face: Face = { ...NEUTRAL_FACE, ...(def.expressions[expression] || {}) };
  if (auto && damage > 0.05 && expression !== 'injured') {
    const inj = { ...NEUTRAL_FACE, ...def.expressions.injured };
    for (const k of Object.keys(face) as (keyof Face)[]) face[k] = face[k] + (inj[k] - face[k]) * damage * 0.7;
  }
  // deterministic blink (never during closed-eye states)
  const per = 3.4 + hash(def.id.length * 31 + def.id.charCodeAt(0)) * 1.3;
  const u = mod(frame / fps + hash(def.id.charCodeAt(1)) * 2, per);
  const blink = u > per - 0.2 ? 1 - Math.sin(((u - (per - 0.2)) / 0.2) * Math.PI) : 1;

  // weapon
  let equip: 'none' | 'primary' | 'secondary' = props.weapon === 'drawn' ? 'primary' : props.weapon === 'alt' ? 'secondary' : 'none';
  if (clip.equipAt) equip = clip.equipAt(t);
  else if (clip.equip) equip = clip.equip;

  // sockets
  const sockets: Record<string, J> = {};
  const j = rig.j;
  for (const k of ['head', 'headTop', 'chest', 'back', 'chestFront', 'palmL', 'palmR', 'wristL', 'wristR', 'groundL', 'groundR', 'groundMid', 'root', 'toeL', 'toeR', 'neck', 'pelvis']) if (j[k]) sockets[k] = j[k];
  const winfo = equip === 'secondary' ? def.weapons.secondary : def.weapons.primary;
  if (winfo && equip !== 'none') {
    for (const s of winfo.sockets) sockets[`weapon.${s.name}`] = rig.proj(add(j.palmR.p, mul(rig.wdir, s.dist)));
  }
  if (def.sockets) Object.assign(sockets, def.sockets({ rig }));
  const speedDrag = (clip.rootSpeed ?? 0) + (props.velocity ?? 0);
  // nearest contact frame (within 1 frame)
  let contact: string | null = null;
  for (const cf of clip.contacts || []) if (Math.abs(mod(t, clip.dur) - cf.t) < 0.5 / fps) contact = `${cf.kind}:${cf.label || ''}`;
  return { def, clip, t, pose, rig, hist, face, blink, ability, equip, speedDrag, yaw, sockets, expression, contact };
}

function rigOverlay(st: ResolvedState): ReactNode {
  const j = st.rig.j;
  const bones: [string, string][] = [['pelvis', 'waist'], ['waist', 'neck'], ['neck', 'head'], ['neck', 'shoulderL'], ['neck', 'shoulderR'], ['shoulderL', 'elbowL'], ['elbowL', 'wristL'], ['shoulderR', 'elbowR'], ['elbowR', 'wristR'],
    ['pelvis', 'hipL'], ['pelvis', 'hipR'], ['hipL', 'kneeL'], ['kneeL', 'ankleL'], ['hipR', 'kneeR'], ['kneeR', 'ankleR'], ['ankleL', 'toeL'], ['ankleR', 'toeR'], ['ankleL', 'heelL'], ['ankleR', 'heelR']];
  return (
    <g>
      {bones.map(([a, b], i) => j[a] && j[b] && <line key={i} x1={j[a].x} y1={j[a].y} x2={j[b].x} y2={j[b].y} stroke="#3cffb0" strokeWidth="1.2" opacity="0.9" />)}
      {Object.entries(j).filter(([k]) => !['root', 'groundMid'].includes(k)).map(([k, p]) => <circle key={k} cx={p.x} cy={p.y} r={1.6} fill="#fff" stroke="#00b37a" strokeWidth="0.6" />)}
      {Object.entries(st.sockets).filter(([k]) => k.startsWith('weapon') || k.startsWith('fx')).map(([k, p]) => <circle key={k} cx={p.x} cy={p.y} r={2.4} fill="none" stroke="#ff4fa3" strokeWidth="1" />)}
      {(['groundL', 'groundR'] as const).map((k) => <g key={k}><circle cx={j[k].x} cy={j[k].y} r={2.2} fill={st.rig.grounded[k === 'groundL' ? 'L' : 'R'] ? '#ffd23c' : 'none'} stroke="#ffd23c" strokeWidth="0.8" /></g>)}
    </g>
  );
}

export function CharacterLayer(props: CharacterProps): ReactNode {
  if (props.visible === false) return null;
  const st = resolve(props);
  const { def } = st;
  const uid = props.uid || `fr-${def.id}`;
  let cnt = 0;
  const n = () => `${uid}-i${cnt++}`;
  const flip = props.facing === -1 ? -1 : 1;
  const light = makeLight(props.lighting, flip);
  const ctx: DrawCtx = {
    def, rig: st.rig, hist: st.hist, lag: LAG, t: st.t, frame: props.frame ?? 0, fps: props.fps ?? 30, clip: st.clip, pose: st.pose,
    face: st.face, blink: st.blink, light, uid, n, damage: clamp(props.damage ?? 0, 0, 1), equip: st.equip, holstered: true,
    ability: st.ability, speedDrag: st.speedDrag, yaw: st.yaw, showSockets: !!props.showRig, wLen: 0, flip, sockets: st.sockets, cull: props.cull,
  };
  const layers: Layer[] = def.draw(ctx).sort((a, b) => a.z - b.z);
  const scale = props.scale ?? 1;
  const x = props.x ?? 0, y = props.y ?? 0;
  const bf = st.ability?.def.body?.(st.ability.p, st.ability.t) || {};
  const j = st.rig.j;
  const air = st.pose.air;
  const sh = (
    <ellipse cx={j.groundMid.x + st.pose.tx} cy={j.groundMid.y + 0.5} rx={def.P.height * 0.17 * (1 - clamp(air / 120, 0, 0.5)) * (1 + (bf.stretch ?? 0) * 0.4)} ry={def.P.height * 0.035} fill="#05020c" opacity={(0.5 - clamp(air / 160, 0, 0.3)) * (bf.hide ? 0.2 : 1)} filter={`url(#${uid}-b3)`} />
  );
  const mist = bf.mist ?? 0;
  const bodyT = `translate(${f2(st.pose.tx)} 0)` + (bf.stretch ? ` translate(${f2(j.groundMid.x)} 0) scale(${f2(1 + bf.stretch)} ${f2(1 - bf.stretch * 0.12)}) translate(${f2(-j.groundMid.x)} 0)` : '');
  const op = clamp((props.opacity ?? 1) * 1, 0, 1);
  return (
    <g transform={`translate(${f2(x)} ${f2(y)}) scale(${f2(scale * flip)} ${f2(scale)})`} opacity={op}>
      <Defs uid={uid} />
      {mist > 0 && (
        <filter id={`${uid}-mist`} x="-40%" y="-30%" width="180%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.025 0.045" numOctaves="2" seed={7} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={mist * 46} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation={mist * 2.4} />
        </filter>
      )}
      {props.shadow !== false && <g transform={`translate(${f2(st.pose.tx)} 0)`}>{sh}</g>}
      {st.ability?.def.below?.(ctx, st.ability.p, st.ability.t)}
      <g transform={bodyT} opacity={bf.hide ? 0 : bf.opacity ?? 1} filter={mist > 0 ? `url(#${uid}-mist)` : undefined}>
        {layers.map((l) => <g key={l.key}>{l.node}</g>)}
      </g>
      <g transform={`translate(${f2(st.pose.tx)} 0)`}>
        {st.ability?.def.above?.(ctx, st.ability.p, st.ability.t)}
        {props.showRig && rigOverlay(st)}
      </g>
    </g>
  );
}

export interface CharacterSVGProps extends CharacterProps { width?: number; height?: number; viewBox?: string; background?: string; style?: React.CSSProperties; className?: string }
/** Standalone SVG — drop into any React / Remotion composition. */
export function CharacterSVG(p: CharacterSVGProps) {
  const w = p.width ?? 1080, h = p.height ?? 1920;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={w} height={h} viewBox={p.viewBox ?? `0 0 ${w} ${h}`} style={p.style} className={p.className}>
      {p.background ? <rect x="-2000" y="-2000" width="5000" height="5000" fill={p.background} /> : null}
      <CharacterLayer {...p} />
    </svg>
  );
}

/** Pure helper: effect sockets / contact frames / ground anchors for a given frame (no rendering). */
export function getCharacterSockets(props: CharacterProps) {
  const st = resolve(props);
  return { sockets: st.sockets, grounded: st.rig.grounded, contact: st.contact, clip: st.clip.id, rootSpeed: st.clip.rootSpeed ?? 0 };
}

/** Consistent head-anchored portrait frame, derived from the real rig at the portrait pose. */
export function portraitFrame(def: CharacterDef) {
  const p = def.portrait;
  const st = resolve({ id: def.id, frame: Math.round(p.t * 30), clip: p.clip, yaw: p.yaw, weapon: p.weapon ?? 'sheathed' });
  const h = st.rig.j.head, R = def.P.headR;
  return { cx: h.x + R * 0.15, cy: h.y + R * 1.2, size: R * 7.4 };
}
export function portraitViewBox(def: CharacterDef) {
  const p = portraitFrame(def);
  return `${f2(p.cx - p.size / 2)} ${f2(p.cy - p.size / 2)} ${f2(p.size)} ${f2(p.size)}`;
}
const portraitCull = (def: CharacterDef): [number, number, number, number] => { const p = portraitFrame(def); return [p.cx - p.size / 2, p.cy - p.size / 2, p.cx + p.size / 2, p.cy + p.size / 2]; };
/** Square portrait from the real animated model (no text, transparent background). */
export function PortraitSVG({ id, lighting = 'cinematic', size = 1024, uid, background }: { id: string; lighting?: CharacterProps['lighting']; size?: number; uid?: string; background?: string }) {
  const def = getCharacterDef(id);
  const p = def.portrait;
  return (
    <CharacterSVG id={id} width={size} height={size} viewBox={portraitViewBox(def)} cull={portraitCull(def)} frame={Math.round(p.t * 30)} clip={p.clip} yaw={p.yaw} expression={p.expression}
      weapon={p.weapon ?? 'sheathed'} shadow={false} lighting={lighting} uid={uid || `${id}-portrait`} background={background} />
  );
}
export { rot };
export type { V3 };
