// Public, renderer-independent character package contract (Fate Roulette Character Asset Studio).
// Every package exposes the same props, whether used in the preview studio or a future Remotion composition:
//   <svg><Character frame={useCurrentFrame()} x={540} y={1500} scale={1.2} yaw={38} clip="walk" ... /></svg>
// Everything is a pure function of props (no wall-clock, no unseeded randomness).
import type React from 'react';
import type { Lighting, LightingName } from '../rig/paint';
import type { ClipMetaOut } from '../motion/clips';

export type ViewName = 'front' | 'threeQuarter' | 'side' | 'back';
export const VIEW_YAW: Record<ViewName, number> = { front: 0, threeQuarter: 38, side: 90, back: 180 };
export type WeaponState = 'drawn' | 'stowed' | 'hidden';
export type Role = 'hunter' | 'protector';

export interface AbilityState {
  id: string;
  /** global frame at which the ability begins */
  start: number;
  intensity?: number;
  /** optional target point in character-local px (before scale); defaults to the ability's built-in reach */
  target?: { x: number; y: number };
}

export interface CharacterProps {
  frame: number;
  fps?: number;
  /** ground-anchor position in the host SVG's coordinate space */
  x?: number;
  y?: number;
  scale?: number;
  /** viewing angle in degrees: 0 front, 38 three-quarter, 90 side (faces right), 180 back */
  yaw?: number;
  /** 1 faces right / -1 mirrors */
  facing?: 1 | -1;
  clip?: string;
  clipStart?: number;
  speed?: number;
  expression?: string;
  weapon?: WeaponState;
  /** 0 pristine .. 1 critically damaged */
  damage?: number;
  ability?: AbilityState | null;
  lighting?: LightingName | Lighting;
  opacity?: number;
  visible?: boolean;
  /** disambiguates SVG ids when the same character appears twice in one SVG */
  instanceId?: string;
  showRig?: boolean;
  showSockets?: boolean;
  shadow?: boolean;
}

export interface Socket {
  id: string;
  kind: 'weapon-grip' | 'weapon-contact' | 'effect' | 'ground' | 'face' | 'projectile';
  x: number;
  y: number;
  /** direction of the socket in degrees (screen space) when meaningful */
  angle?: number;
}

export interface AbilityDef {
  id: string;
  label: string;
  /** clip played while the ability runs */
  clip: string;
  /** ability duration in frames */
  frames: number;
  /** frame at which the ability connects / peaks */
  contact: number;
  description: string;
  loreStatus: 'proposed' | 'approved';
  params: Record<string, number>;
}

export interface Cam { cx: number; cy: number; h: number }

export interface CharacterRender {
  back: React.ReactNode;
  body: React.ReactNode;
  front: React.ReactNode;
  rig: React.ReactNode;
  sockets: Socket[];
  /** ground shadow ellipse (local px) */
  groundShadow: { rx: number; ry: number; cx: number };
}

export interface CharacterPackage {
  id: string;
  name: string;
  nameVi: string;
  role: Role;
  version: string; // e.g. v001
  heightM: number;       // real-world height used for scale comparison
  unitsHeight: number;   // drawn height in local px
  silhouetteNote: string;
  palette: { name: string; hex: string }[];
  clips: ClipMetaOut[];
  expressions: string[];
  abilities: AbilityDef[];
  weapon: { id: string; label: string; stowedLabel: string };
  cams: { full: Cam; face: Cam; portrait: Cam };
  render: (props: CharacterProps) => CharacterRender;
  /** <g> fragment for embedding inside any SVG */
  Component: React.FC<CharacterProps>;
  /** sockets in host-SVG coordinates (after x/y/scale/facing) */
  getSockets: (props: CharacterProps) => Socket[];
  contactFrames: (clipId: string) => Record<string, number>;
}
