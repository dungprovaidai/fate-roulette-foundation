import type { ReactNode } from 'react';
import type { Pose } from './core';

export type Role = 'hunter' | 'protector';
export type WeaponState = 'drawn' | 'stowed' | 'absent';
export type LightingPreset = 'neutral' | 'cinematic';

export interface LightingConfig {
  preset: LightingPreset;
  /** azimuth of key light in view space, degrees (-90 left .. 90 right) */
  azimuth: number;
  elevation: number;
  key: string; // key light tint
  rim: string; // back/rim light tint
  shadow: string; // shadow tint
  contrast: number; // 0..1 how deep shadow bands go
  rimStrength: number; // 0..1
  glow: number; // 0..1.5 multiplier for emissive VFX
}

export interface AbilityDef {
  id: string;
  name: string;
  summary: string;
  clip: string;
  duration: number; // frames
  /** proposed lore only - never approved automatically */
  lore: 'proposed';
}
export interface AbilityState { id: string; startFrame: number; intensity?: number }

export interface ContactFrame { frame: number; kind: 'weapon-contact' | 'foot-plant' | 'impact' | 'release' | 'recall' | 'landing' | 'effect'; socket?: string; note?: string }
export interface ClipDef {
  id: string;
  label: string;
  category: 'idle' | 'locomotion' | 'attack' | 'defense' | 'reaction' | 'signature' | 'emote';
  duration: number; // frames @ 30fps
  loop: boolean;
  contacts?: ContactFrame[];
  pose: (t: number) => Pose;
}

export interface CharacterProps {
  frame: number;
  fps?: number;
  x?: number;
  y?: number;
  scale?: number; // multiplier on 1 rig unit (cm) = 1 px
  view?: number; // degrees: 0 front, 45 3/4, 90 side(right), 180 back, negative = mirrored
  clip?: string;
  clipStartFrame?: number;
  speed?: number;
  expression?: string;
  weapon?: WeaponState;
  damage?: number; // 0..1
  ability?: AbilityState | null;
  lighting?: LightingConfig | LightingPreset;
  opacity?: number;
  visible?: boolean;
  showRig?: boolean;
  showSockets?: boolean;
  groundShadow?: boolean;
  targetProxy?: boolean; // spectral stand-in target for ability demos
  extra?: { lives?: number; [k: string]: number | undefined };
}

export interface Socket {
  id: string;
  kind: 'weapon-contact' | 'effect' | 'ground' | 'body';
  x: number; // rig units (cm), origin at ground anchor, y down
  y: number;
  depth?: number;
}
export interface RigViz { bones: [number, number, number, number][]; joints: [number, number][] }

export interface ResolvedProps extends Required<Omit<CharacterProps, 'ability' | 'extra' | 'lighting' | 'weapon'>> {
  ability: AbilityState | null;
  abilityT: number | null; // frames since ability start
  abilityDef: AbilityDef | null;
  lighting: LightingConfig;
  weapon: WeaponState;
  extra: { lives?: number; [k: string]: number | undefined };
  t: number; // clip-local frames (already speed-scaled, looped/clamped)
  clipDef: ClipDef;
  uid: string;
}
export interface RenderOutput { node: ReactNode; sockets: Socket[]; rig: RigViz; ground?: { rx: number; ry: number } }

export interface PortraitSpec { view: number; clip: string; frame: number; expression: string; cx: number; cy: number; size: number; lighting: LightingPreset }

export interface CharacterModule {
  id: string;
  name: string;
  title: string;
  role: Role;
  version: string; // package version, e.g. 'v001'
  heightCm: number; // nominal standing/body height used for scale comparison
  fitScale: number; // scale that fills ~1000px tall frame
  clips: Record<string, ClipDef>;
  defaultClip: string;
  expressions: string[];
  abilities: AbilityDef[];
  weaponLabel: string;
  weaponStates: Record<WeaponState, string>;
  portrait: PortraitSpec;
  focus: { cx: number; cy: number }; // framing center in rig units for stage
  abilitySpan: number; // rig units visible when previewing abilities
  render: (p: ResolvedProps) => RenderOutput;
}
