// defineCharacter: turns a rig-specific spec (rest pose, clip library, expressions, abilities, draw function) into a
// CharacterPackage with the shared public API. Pure + frame-driven.
import React from 'react';
import { hash } from '../../../core/math';
import { ClipLib, PoseRec, clipMeta, evalClip } from '../motion/clips';
import { Ctx, Lighting, resolveLighting } from '../rig/paint';
import type { AbilityDef, CharacterPackage, CharacterProps, CharacterRender, Socket, WeaponState } from './types';

export interface ActiveAbility { def: AbilityDef; t: number; intensity: number; target?: { x: number; y: number } }
export interface DrawState<P extends PoseRec> {
  c: Ctx;
  pose: P;
  /** pose sampled `dt` frames in the past (pose-history cloth, hair, tentacle lag) */
  poseAt: (dt: number) => P;
  frame: number;
  t: number;
  clipId: string;
  yaw: number;
  facing: number;
  L: Lighting;
  weapon: WeaponState;
  damage: number;
  expression: string;
  ability: ActiveAbility | null;
  props: CharacterProps;
}
export interface DrawResult { back?: React.ReactNode; body: React.ReactNode; front?: React.ReactNode; rig?: React.ReactNode; sockets: Socket[]; shadow?: { rx: number; ry: number; cx: number } }
export interface FxResult { back?: React.ReactNode; front?: React.ReactNode; sockets?: Socket[] }

export type ExprTable<P> = Record<string, Partial<P>>;

export interface CharacterSpec<P extends PoseRec> extends Omit<CharacterPackage, 'clips' | 'render' | 'Component' | 'getSockets' | 'contactFrames' | 'expressions' | 'abilities'> {
  rest: P;
  clipLib: ClipLib<P>;
  exprTable: ExprTable<P>;
  abilities: AbilityDef[];
  draw: (s: DrawState<P>) => DrawResult;
  fx?: (s: DrawState<P>, drawn: DrawResult) => FxResult;
}

export const blinkAmount = (frame: number, seed = 0) => {
  const period = 78 + Math.floor(hash(Math.floor(frame / 78) + seed) * 62);
  const k = frame % period;
  if (k > 5) return 1;
  return Math.abs(k - 2.5) / 2.5; // 1 -> 0 -> 1 across 5 frames
};

export function applyExpression<P extends PoseRec>(pose: P, ex: Partial<P> | undefined, frame: number, blink = true): P {
  const o: PoseRec = { ...pose };
  if (ex) {
    for (const k in ex) {
      const v = ex[k] as number;
      if (k === 'eyes') o.eyes = Math.min(o.eyes, v);
      else if (k === 'brow' || k === 'smile') o[k] = (o[k] ?? 0) + v;
      else if (k === 'mouth') o.mouth = Math.max(o.mouth ?? 0, v);
      else o[k] = v;
    }
  }
  if (blink && o.eyes !== undefined) o.eyes = o.eyes * (0.12 + 0.88 * blinkAmount(frame));
  return o as P;
}

export function defineCharacter<P extends PoseRec>(spec: CharacterSpec<P>): CharacterPackage {
  const { rest, clipLib, exprTable, abilities, draw, fx, ...meta } = spec;
  const abilityById = Object.fromEntries(abilities.map((a) => [a.id, a]));

  const render = (props: CharacterProps): CharacterRender => {
    const frame = props.frame;
    const facing = props.facing ?? 1;
    const yaw = props.yaw ?? 38;
    const L = resolveLighting(props.lighting, facing);
    const speed = props.speed ?? 1;
    let clipId = props.clip ?? 'idle';
    let clipStart = props.clipStart ?? 0;
    let ability: ActiveAbility | null = null;
    const ab = props.ability;
    if (ab && abilityById[ab.id]) {
      const def = abilityById[ab.id];
      const local = (frame - ab.start) * speed;
      if (local >= 0 && local <= def.frames + 18) {
        ability = { def, t: local, intensity: ab.intensity ?? 1, target: ab.target };
        if (local <= def.frames) { clipId = def.clip; clipStart = ab.start; }
      }
    }
    const expression = props.expression ?? 'neutral';
    const ex = exprTable[expression] ?? exprTable.neutral;
    const poseAtFrame = (fr: number) => applyExpression(evalClip(clipLib, clipId, fr, clipStart, speed), ex, fr);
    const pose = poseAtFrame(frame);
    const c = new Ctx(`${meta.id.slice(0, 3)}${props.instanceId ?? ''}`, L, yaw, frame);
    const state: DrawState<P> = {
      c, pose, poseAt: (dt) => poseAtFrame(frame - dt), frame, t: Math.max(0, (frame - clipStart) * speed), clipId, yaw, facing, L,
      weapon: props.weapon ?? 'drawn', damage: props.damage ?? 0, expression, ability, props,
    };
    const drawn = draw(state);
    const fxr = fx ? fx(state, drawn) : {};
    return {
      back: <>{fxr.back}{drawn.back}</>,
      body: drawn.body,
      front: <>{drawn.front}{fxr.front}</>,
      rig: drawn.rig,
      sockets: [...drawn.sockets, ...(fxr.sockets ?? [])],
      groundShadow: { rx: 150, ry: 18, cx: 0, ...(drawn.shadow ?? {}) },
    };
  };

  const placed = (props: CharacterProps) => {
    const s = props.scale ?? 1, f = props.facing ?? 1;
    return { s, f, x: props.x ?? 0, y: props.y ?? 0 };
  };

  const Component: React.FC<CharacterProps> = (props) => {
    if (props.visible === false) return null;
    const { s, f, x, y } = placed(props);
    const r = render(props);
    const L = resolveLighting(props.lighting, f);
    return (
      <g transform={`translate(${x} ${y}) scale(${s * f} ${s})`} opacity={props.opacity ?? 1}>
        {props.shadow !== false && (
          <g>
            {L.glow > 0 && <ellipse cx={r.groundShadow.cx} cy={0} rx={r.groundShadow.rx * 1.3} ry={r.groundShadow.ry * 1.6} fill={L.glowColor} opacity={L.glow * 0.25} />}
            <ellipse cx={r.groundShadow.cx} cy={2} rx={r.groundShadow.rx} ry={r.groundShadow.ry} fill={L.ground} opacity={0.38} />
            <ellipse cx={r.groundShadow.cx} cy={2} rx={r.groundShadow.rx * 0.55} ry={r.groundShadow.ry * 0.55} fill={L.ground} opacity={0.35} />
          </g>
        )}
        {r.back}
        {r.body}
        {r.front}
        {props.showRig && r.rig}
        {props.showSockets && r.sockets.map((k) => (
          <g key={k.id}>
            <circle cx={k.x} cy={k.y} r={5} fill="none" stroke={k.kind === 'ground' ? '#7dff9a' : k.kind === 'effect' ? '#ff8bf2' : '#ffd24a'} strokeWidth={2} />
            <circle cx={k.x} cy={k.y} r={1.6} fill="#fff" />
          </g>
        ))}
      </g>
    );
  };

  return {
    ...meta,
    clips: clipMeta(clipLib),
    expressions: Object.keys(exprTable),
    abilities,
    render,
    Component,
    getSockets: (props) => {
      const { s, f, x, y } = placed(props);
      return render(props).sockets.map((k) => ({ ...k, x: x + k.x * s * f, y: y + k.y * s, angle: k.angle === undefined ? undefined : f < 0 ? 180 - k.angle : k.angle }));
    },
    contactFrames: (id) => clipLib[id]?.contacts ?? {},
  };
}

export const defaultRestProps = (frame: number): CharacterProps => ({ frame });
