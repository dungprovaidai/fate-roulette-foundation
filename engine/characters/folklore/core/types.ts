// Public contracts for Fate Roulette character packages.
import type React from 'react';
import type { V3 } from './math';
import type { Cam, Capsule, Lighting, Scene } from './scene';
import type { Clip, Dims, Pose, Skel, WeaponRig, WeaponState } from './humanoid';

export type CharacterId = 'kuchisake-onna' | 'blind-hunter' | 'ma-da' | 'thay-phap';
export type ExprId = 'neutral' | 'angry' | 'fearful' | 'confident' | 'surprised' | 'exhausted' | 'injured' | 'special';
export const EXPR_IDS: ExprId[] = ['neutral', 'angry', 'fearful', 'confident', 'surprised', 'exhausted', 'injured', 'special'];

/** facial control surface (humanoid) */
export interface Face {
  eye: number; // 0 closed .. 1 open .. 1.3 wide
  squint: number; // lower-lid raise 0..1
  brow: number; // -1 angry (inner down) .. +1 worried/afraid (inner up)
  lift: number; // -1 lowered .. +1 raised
  mouth: number; // 0 closed .. 1 open
  curve: number; // -1 frown .. +1 smile
  gx: number; gy: number; // gaze -1..1
  pupil: number; // 0.5 pinpoint .. 1.5 dilated
  strain: number; // 0..1 fatigue / pain: eye bags, tension
  special: number; // character-specific 0..1
}
export const FACE0: Face = { eye: 1, squint: 0, brow: 0, lift: 0, mouth: 0, curve: 0, gx: 0, gy: 0, pupil: 1, strain: 0, special: 0 };
export interface ExprDef { label: string; face: Partial<Face>; pose?: Partial<Pose> }

export interface Sock { x: number; y: number; d: number }
export type Sockets = Record<string, Sock>;

export interface VfxCtx {
  u: number; // ability progress 0..1 (clamped); f = frames since start
  f: number; dur: number;
  sock: Sockets; // projected effect sockets, character-local screen space (ground anchor = 0,0)
  L: Lighting; cam: Cam; uid: string; seed: number;
  yaw: number; // view yaw in degrees
  groundSquash: number; // y-scale for ground-plane circles
}
export interface AbilityDef {
  id: string; name: string; nameVi: string; summary: string;
  loreStatus: 'proposed' | 'approved';
  clip: string; dur: number;
  weapon?: WeaponState;
  behind?: (c: VfxCtx) => React.ReactNode;
  front?: (c: VfxCtx) => React.ReactNode;
  alpha?: (u: number) => number; // character opacity over the ability
  echoes?: { lag: number; alpha: number; tint: string }[];
  /** screen-space displacement of the character during the ability (teleports, lunges); dir = +1 when facing screen right */
  offset?: (u: number, dir: number) => { x: number; y: number };
}

export interface DrawCtx {
  sc: Scene; cam: Cam; L: Lighting; sk: Skel; pose: Pose; face: Face; t: number; seed: number;
  past: (lag: number) => Skel; vel: V3; weapon: WeaponState; damage: number; expr: ExprId; wind: number;
  caps: { torso: Capsule[]; legs: Capsule[]; arms: Capsule[]; head: Capsule[]; all: Capsule[] };
  abilityU: number; abilityId: string | null; blink: number;
}

export interface CharacterMeta {
  id: CharacterId; name: string; nameVi: string; role: 'hunter' | 'protector'; version: 'v001';
  tagline: string; origin: string; height: number;
  palette: string[];
  lore: { powers: string[]; limits: string[]; designNotes: string };
}
export interface CharacterDef {
  meta: CharacterMeta;
  dims: Dims; rest: Pose; weaponRig: WeaponRig; defaultWeapon: WeaponState; weaponStates: WeaponState[];
  clips: Record<string, Clip>; clipOrder: string[]; defaultClip: string;
  expressions: Record<ExprId, ExprDef>;
  abilities: Record<string, AbilityDef>; abilityOrder: string[];
  draw: (c: DrawCtx) => void;
  sockets: (sk: Skel) => Record<string, V3>;
  breath: { amp: number; rate: number };
  portrait: { view: number; zoom: number; focus: 'face' | 'bust' | 'full'; expr: ExprId; clip: string; time: number; lighting: string };
  /** weapon contact points in rig space: tip, edge midpoint, guard ... */
  weaponSockets?: (sk: Skel) => Record<string, V3>;
}

/** Public, composition-facing props. Everything is a pure function of these. */
export interface CharacterProps {
  id: CharacterId;
  frame?: number; startFrame?: number; // composition frame -> local time = (frame-startFrame)*speed
  time?: number; // explicit local animation time in frames (overrides frame)
  clip?: string; speed?: number;
  x?: number; y?: number; scale?: number; // ground anchor in parent SVG space
  view?: number; pitch?: number; // view yaw (0 front, 45 3/4, 90 side facing right, 180 back), camera pitch deg
  expression?: ExprId;
  weapon?: WeaponState;
  damage?: number; // 0..1
  ability?: { id: string; time: number } | null; // time in frames since the ability started
  lighting?: string | Lighting;
  opacity?: number; visible?: boolean;
  fromClip?: { clip: string; time: number; blend: number } | null; // crossfade from a previous clip
  showRig?: boolean; groundShadow?: boolean; uid?: string;
}
