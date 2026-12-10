import type { ReactNode } from 'react';
import type { EaseId, Pt, V3 } from './math';

// ---------------------------------------------------------------------------
// Pose channels (all numbers; lengths in character units ~ cm, angles radians)
// ---------------------------------------------------------------------------
export const POSE_KEYS = [
  'tx', 'rx', 'rz', 'air', 'crouch', 'lean', 'roll', 'bodyYaw', 'pelvisYaw', 'chestYaw', 'chestLean',
  'headYaw', 'headPitch', 'headRoll',
  'rhx', 'rhy', 'rhz', 'lhx', 'lhy', 'lhz', 'rwr', 'lwr', 'rgrip', 'lgrip', 'ltw',
  'rfx', 'rfz', 'rfl', 'rfp', 'rfy', 'lfx', 'lfz', 'lfl', 'lfp', 'lfy',
  'wp', 'wy', 'wr',
  'fx1', 'fx2', 'fx3', 'fx4',
] as const;
export type PoseKey = (typeof POSE_KEYS)[number];
export type Pose = Record<PoseKey, number>;
export type PosePartial = Partial<Pose>;

export const REST: Pose = {
  tx: 0, rx: 0, rz: 0, air: 0, crouch: 0, lean: 0, roll: 0, bodyYaw: 0, pelvisYaw: 0, chestYaw: 0, chestLean: 0,
  headYaw: 0, headPitch: 0, headRoll: 0,
  rhx: 0.17, rhy: -0.92, rhz: 0.04, lhx: 0.17, lhy: -0.92, lhz: 0.04, rwr: 0, lwr: 0, rgrip: 0.3, lgrip: 0.3, ltw: 0,
  rfx: 0, rfz: 0, rfl: 0, rfp: 0, rfy: 0.12, lfx: 0, lfz: 0, lfl: 0, lfp: 0, lfy: 0.12,
  wp: -1.2, wy: 0, wr: 0,
  fx1: 0, fx2: 0, fx3: 0, fx4: 0,
};

// ---------------------------------------------------------------------------
export type Equip = 'none' | 'primary' | 'secondary';
export type KeyDef = [number, PosePartial, EaseId?];
export type ProcFn = (t: number, dur: number, pose: Pose, base: Pose) => void;
export type ExpressionId = 'neutral' | 'angry' | 'fearful' | 'confident' | 'surprised' | 'exhausted' | 'injured' | 'signature';
export const EXPRESSIONS: ExpressionId[] = ['neutral', 'angry', 'fearful', 'confident', 'surprised', 'exhausted', 'injured', 'signature'];

export interface ContactFrame { t: number; kind: 'hit' | 'foot' | 'release' | 'cast' | 'draw' | 'land'; label?: string }
export interface Clip {
  id: string; label: string; dur: number; loop: boolean; keys: KeyDef[];
  base?: PosePartial; proc?: ProcFn; expr?: ExpressionId; equip?: Equip; equipAt?: (t: number) => Equip;
  rootSpeed?: number; contacts?: ContactFrame[]; tags?: string[];
  /** internal compiled tracks */
  _tracks?: Record<string, { t: number; v: number; e: EaseId }[]>;
}

export interface Face {
  open: number; browY: number; browTilt: number; lid: number; smile: number; mouth: number; mouthW: number;
  fang: number; pupil: number; lookX: number; lookY: number; blush: number; sweat: number; squint: number; glow: number;
}
export const NEUTRAL_FACE: Face = {
  open: 1, browY: 0, browTilt: 0, lid: 0, smile: 0, mouth: 0, mouthW: 1, fang: 0, pupil: 1, lookX: 0, lookY: 0,
  blush: 0, sweat: 0, squint: 0, glow: 0,
};

// ---------------------------------------------------------------------------
export interface Proportions {
  height: number; headR: number; neck: number; torso: number; shoulderW: number; hipW: number;
  chest: [number, number]; waist: [number, number]; hip: [number, number];
  ua: number; fa: number; hand: number; th: number; sh: number; foot: number; ankle: number;
  rad: { ua: [number, number]; fa: [number, number]; th: [number, number]; sh: [number, number] };
  head: { ax: number; ay: number; az: number; jaw: number; chin: number };
  foreGrip: number;
}

export interface J { p: V3; x: number; y: number; d: number }

export interface Rig {
  P: Proportions; pose: Pose; yaw: number; cy: number; sy: number;
  j: Record<string, J>;
  proj: (p: V3) => J;
  fr: { pelvis: (v: V3) => V3; lower: (v: V3) => V3; chest: (v: V3) => V3; head: (v: V3) => V3 };
  yawChest: number; yawHead: number; yawPelvis: number;
  wdir: V3; wdirS: Pt; grounded: { L: boolean; R: boolean };
}

export interface Light {
  dx: number; dy: number; key: string; rim: string; amb: number; shade: number; shadeSize: number; rimSize: number;
  tint: string; tintAmt: number; preset: string; glowBoost: number;
}
export interface LightingConfig {
  preset?: 'neutral' | 'cinematic'; angle?: number; key?: string; rim?: string; ambient?: number; shade?: number; tint?: string;
}

export interface WeaponInfo {
  id: string; name: string; len: number; foreGrip?: number;
  holster: { joint: 'chest' | 'pelvis'; offset: V3; pitch: number; yaw: number; z?: number };
  sockets: { name: string; dist: number }[];
}

export interface AbilityDef {
  id: string; label: string; clip: string; dur: number; lore: string; proposed: true;
  params: Record<string, number | string>;
  /** drawn behind the character */
  below?: (c: DrawCtx, p: number, t: number) => ReactNode;
  /** drawn in front of the character */
  above?: (c: DrawCtx, p: number, t: number) => ReactNode;
  /** body-level effect (dissolve, mist, etc.) */
  body?: (p: number, t: number) => { opacity?: number; mist?: number; stretch?: number; hide?: boolean };
}

export interface AbilityRuntime { def: AbilityDef; p: number; t: number; intensity: number; aim: number }

export interface Layer { z: number; node: ReactNode; key: string }

export interface DrawCtx {
  def: CharacterDef; rig: Rig; hist: Rig[]; lag: number; t: number; frame: number; fps: number;
  clip: Clip; pose: Pose; face: Face; blink: number; light: Light; uid: string; n: () => string;
  damage: number; equip: Equip; holstered: boolean; ability: AbilityRuntime | null; speedDrag: number;
  yaw: number; showSockets: boolean; wLen: number; flip: number; sockets: Record<string, J>; cull?: [number, number, number, number];
}

export interface CharacterDef {
  id: string; name: string; role: 'hunter' | 'protector'; version: string;
  P: Proportions; rest?: PosePartial;
  clips: Record<string, Clip>; clipOrder: string[]; defaultClip: string;
  expressions: Record<ExpressionId, Partial<Face>>;
  abilities: Record<string, AbilityDef>;
  weapons: { primary: WeaponInfo; secondary?: WeaponInfo };
  draw: (c: DrawCtx) => Layer[];
  portrait: { cx: number; cy: number; size: number; yaw: number; clip: string; expression: ExpressionId; t: number; weapon?: 'sheathed' | 'drawn' | 'alt' };
  palette: Record<string, string>;
  poseNotes: Record<string, string>;
  /** effect sockets (names -> J) computed after rig solve */
  sockets?: (c: { rig: Rig; ctx?: DrawCtx }) => Record<string, J>;
}

export interface CharacterProps {
  id: string;
  frame?: number; fps?: number; clip?: string; clipStartFrame?: number; speed?: number;
  x?: number; y?: number; scale?: number; yaw?: number; facing?: 1 | -1;
  expression?: ExpressionId | 'auto';
  weapon?: 'sheathed' | 'drawn' | 'alt';
  damage?: number;
  ability?: { id: string; startFrame: number; intensity?: number; aim?: number } | null;
  lighting?: 'neutral' | 'cinematic' | LightingConfig;
  opacity?: number; visible?: boolean; showRig?: boolean; uid?: string; shadow?: boolean; cull?: [number, number, number, number];
  /** optional world velocity hint (units/s) for cloth drag when position is animated externally */
  velocity?: number;
}
