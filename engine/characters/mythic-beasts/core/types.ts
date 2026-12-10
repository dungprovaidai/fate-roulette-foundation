// Public, backward-compatible character API shared by every Fate Roulette character package.
import type { Scene, LightCfg } from './scene';
import type { ClipDef, Pose } from './pose';
import type { Prop, Skel } from './solver';
import type { V3 } from './math3';

export type WeaponState = 'drawn' | 'stowed' | 'none';
export type FacingInput = 'left' | 'right' | 'front' | 'back' | 'threeQuarter' | number;

/** Everything a composition needs to place and drive a character. All fields except `frame` are optional. */
export interface CharacterProps {
  frame: number; // composition frame (30 fps by default)
  fps?: number;
  clip?: string; // animation clip id (see def.clips)
  clipStartFrame?: number; // frame at which the clip began (default 0)
  localTime?: number; // alternative: explicit local clip frame (overrides frame - clipStartFrame)
  speed?: number; // playback speed multiplier (default 1)
  position?: { x: number; y: number }; // screen position of the ground anchor
  scale?: number;
  facing?: FacingInput; // view azimuth: 0 front · 90 side (facing right) · 180 back · 270 side (facing left)
  elevation?: number; // camera elevation in degrees (default 12)
  expression?: string;
  weapon?: WeaponState;
  damage?: number; // 0..1 damage state (wounds, frost cracks, slump)
  ability?: { id: string; startFrame: number; intensity?: number; target?: { x: number; y: number } } | null;
  lighting?: 'neutral' | 'cinematic' | LightCfg;
  opacity?: number;
  visible?: boolean;
  rig?: boolean; // draw skeleton / socket overlay
  groundShadow?: boolean;
  uid?: string; // unique id prefix when several instances share a page
}

export interface Socket { world: V3; screen: { x: number; y: number } }
export interface CharacterState {
  clip: string; localFrame: number; azimuth: number;
  sockets: Record<string, Socket>;
  groundAnchors: { l: { x: number; y: number; grounded: boolean } | null; r: { x: number; y: number; grounded: boolean } | null };
  contacts: { frame: number; type: string; socket: string; note?: string; active: boolean }[];
  weaponContact: Socket | null;
  pose: Pose;
}

export interface BuildCtx {
  S: Scene; sk: Skel; p: Pose; f: number; t: number; weapon: WeaponState; damage: number;
  drag: V3; ab: { id: string; ap: number; f: number; k: number; target?: { x: number; y: number } } | null;
  P: Prop; expr: string; clip: string;
}
export interface FxCtx extends BuildCtx { ap: number; f: number; k: number; side: 'back' | 'front'; target: V3 }

export interface AbilityDef {
  id: string; label: string; description: string; frames: number; clip: string;
  loreStatus: 'proposed' | 'approved';
  params: Record<string, number | string>;
  /** draw VFX into ctx.S. Called twice: side 'back' (behind body) then 'front'. */
  vfx: (c: FxCtx) => void;
  bodyAlpha?: (ap: number) => number;
  /** extra rendered copies of the character (clones, afterimages). dx/dz in character space; dt = frame offset */
  instances?: (ap: number, f: number) => { dx: number; dz: number; dt: number; alpha: number; tint?: string; scale?: number }[];
  /** modifies pose while ability runs (e.g. levitation, growth) */
  pose?: (ap: number, p: Pose) => Pose;
}
export interface CharacterMeta {
  id: string; name: string; nameVi: string; role: 'hunter' | 'protector'; version: string; origin: string; archetype: string;
  heightPx: number; rigType: string; description: string; loreStatus: 'proposed'; notes: string[];
}
export interface CharacterDef {
  meta: CharacterMeta;
  prop: Prop;
  rest: Pose;
  clips: ClipDef[];
  expressions: Record<string, Pose>;
  abilities: AbilityDef[];
  weapons: { id: string; label: string; length: number }[];
  palette: Record<string, string>;
  build: (c: BuildCtx) => void;
  sockets: (c: BuildCtx) => Record<string, V3>;
  portrait: { socket: string; size: number; az: number; dx?: number; dy?: number };
  /** default framing for full-body views */
  stage: { height: number; centerY: number };
  defaultClip: string;
  /** bounding length for the weapon (px) at weapon scale 1 */
  weaponLen?: number;
}
