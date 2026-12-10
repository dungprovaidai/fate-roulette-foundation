# Character Asset Studio — Batch 03: Beasts and Legends

`wendigo` · `werewolf` · `medusa` · `sun-wukong` — versioned packages at `engine/characters/mythic-beasts/<id>/v001/`
(`rig.ts` proportions + expressions · `character.ts` model, weapon, sockets · `clips.ts` animation library · `abilities.ts` signature VFX · `index.ts` public export).
Shared systems (backward-compatible, beside the existing `engine/rig`): `core/` — 3D skeleton + IK solver, 2.5D cel-shaded vector renderer, pose/keyframe library.
Everything is source-code geometry: no images, models, spritesheets or recorded animation. Output is a plain SVG string (also rasterised via resvg for PNG assets).

## Use in a Remotion composition (no preview app import)
```tsx
import { useCurrentFrame } from 'remotion';
import { Character } from '../engine/characters/Character'; // React adapter
export const Shot = () => {
  const frame = useCurrentFrame();
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
      <Character id="werewolf" frame={frame} clip="run" clipStartFrame={30} speed={1}
        position={{ x: 300, y: 1500 }} scale={4} facing="right" expression="angry" weapon="drawn" damage={0.2}
        ability={{ id: 'claw-assault', startFrame: 120 }} lighting="cinematic" />
    </svg>);
};
```
Pure API (no React): `renderCharacter(def, props) → "<g>…</g>"`, `characterState(def, props)` → sockets (world + screen), ground anchors, contact frames; `renderPortraitSvg`, `renderDesignSheetSvg`.
Props: `frame, fps, clip, clipStartFrame | localTime, speed, position, scale, facing('left'|'right'|'front'|'back'|'threeQuarter'|azimuth°), elevation, expression, weapon('drawn'|'stowed'|'none'), damage 0..1, ability{id,startFrame,intensity,target}, lighting('neutral'|'cinematic'|LightCfg), opacity, visible, rig, groundShadow, uid`.
All state derives from `frame` only (no clocks, no unseeded randomness). Give each simultaneous instance of one character a distinct `uid`.
Sockets: `root head chest pelvis hand_l hand_r weapon_grip weapon_tip ground_l ground_r fx_eyes fx_mouth fx_chest fx_back` + per-character (`fx_claw_*`, `fx_antler_*`, `fx_tail_tip`, `weapon_blade`, `fx_cloud`…). Clip metadata carries `contacts[]` (frame, type, socket) and `groundSpeed` for treadmill/root-motion matching.

## Regenerate assets / QA
`npx tsx scripts/export-assets.ts` → `assets/characters/<id>/v001/{portrait,design-sheet,turnaround}.png`, `expressions/`, `meta.json`.
`npx tsx --test engine/tests/characters.test.ts` — determinism, coverage, NaN, socket and foot-plant checks.
Preview studio: `production/labs/CharacterStudio.tsx` (self-contained; Vite).

Status: all four designs are **concept / proposed lore** — not approved, not appeared. Abilities are proposed lore until the owner approves.
