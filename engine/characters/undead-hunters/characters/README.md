# Fate Roulette · Character packages (Batch 06 — Undead Hunters)

Dracula (`dracula`, hunter) · Van Helsing (`van-helsing`, protector) · Ancient Jiangshi (`ancient-jiangshi`, hunter) · Nezha (`nezha`, protector).
Everything is generated from source code (TypeScript + SVG, procedural rig/IK, deterministic maths). No images, models, spritesheets or recorded animation are used.

## Layout
```
engine/characters/undead-hunters/core/          math, pose channels, shared types
engine/characters/undead-hunters/rig/           humanoid rig: 3D joints, 2-bone IK, auto ground-contact, view-yaw projection
engine/characters/undead-hunters/motion/        keyframe clip compiler, gait generator, shared state clips, history-based secondary motion (cape / ribbon / hair / cloth)
engine/characters/undead-hunters/render/        cel-shading primitive, lofted torso/head/limbs, face system, weapon sockets, damage decals
engine/characters/undead-hunters/vfx/           bats, flames, silk ribbons, tendrils, sigils, wisps, particle emitter
engine/characters/undead-hunters/character/     runtime (<CharacterSVG/>, <CharacterLayer/>, <PortraitSVG/>, getCharacterSockets)
engine/characters/undead-hunters/registry/      code registry (registerCharacter) – earlier batches register through the same call
engine/characters/undead-hunters/characters/<id>/v001/{art.tsx, clips.ts, index.tsx}   rig proportions, animation library, weapons, expressions, abilities + VFX
assets/characters/<id>/v001/{portrait.png, turnaround.png, design-sheet.png, meta.json}   rendered by scripts/build-assets.tsx from the live models
data/characters/<id>.json  repository records (status "concept", loreStatus "proposed", not approved, not appeared)
```

## Using a character in a Remotion composition
```tsx
import '../engine/registry';                      // registers all characters
import { CharacterSVG, CharacterLayer, getCharacterSockets } from '../engine/character/runtime';
const frame = useCurrentFrame();
<CharacterSVG width={1080} height={1920} id="nezha" frame={frame} fps={30}
  x={540} y={1500} scale={5} yaw={30} facing={1}
  clip="run" clipStartFrame={0} speed={1} expression="auto" weapon="drawn" damage={0}
  ability={{ id: 'fire-wheel', startFrame: 90 }} lighting="cinematic" opacity={1} />
```
`<CharacterLayer/>` renders a `<g>` for use inside your own `<svg>`. Props: `id, frame, fps, clip, clipStartFrame, speed, x, y, scale, yaw (0 front, 90 faces right, 180 back), facing (±1 mirror), expression, weapon (sheathed|drawn|alt), damage (0..1), ability {id,startFrame,intensity,aim}, lighting ('neutral'|'cinematic'|config), opacity, visible, showRig, uid, velocity`.
Give every simultaneous instance a distinct `uid`. All output is a pure function of props (no clocks, no unseeded randomness).

`getCharacterSockets(props)` → `{ sockets, grounded:{L,R}, contact, clip, rootSpeed }`: effect sockets (`head, chest, back, palmL/R, groundL/R, weapon.tip …`), foot ground anchors, the animation contact frame for that frame (`hit|foot|release|cast|draw|land`), and the clip's root speed (units/s) for locomotion clips. Clip metadata (`contacts`, `rootSpeed`, `dur`) is also in each package's `meta.json`.

Character scale: units ≈ cm (Dracula 192, Van Helsing 186, Jiangshi 172, Nezha 152). Local pose channels `fx1..fx4` are character-specific (see `poseNotes`).

## Abilities (all *proposed lore* until approved)
| id | abilities |
|---|---|
| dracula | `bat-swarm`, `blood-magic`, `mist-step` |
| van-helsing | `holy-shot`, `ward`, `tactical-switch` |
| ancient-jiangshi | `supernatural-leap`, `life-absorb`, `summon` |
| nezha | `fire-wheel`, `spear-strike`, `ribbon-control` |

Each ability has `params`, a clip, `dur`, and `below/above/body` VFX hooks; `ability.aim` (deg) aims directional effects.

## Reusable systems built this batch
Cape (hand-lift wings, front layering, view-aware lining) · swarm transformation (bats ⇄ body dissolve) · mist (turbulence displacement) · airborne combat (`air`, `tx`) · weapon switching (`equipAt`, holster sockets) · ribbon physics (history-sampled chains + hand control, twisting two-faced silk) · fire wheels.

## Rebuild assets / preview
`npx tsx scripts/build-assets.tsx [id…]` renders portraits (1024², transparent, head-anchored frame), turnarounds and design sheets from the live models. `npm run dev` opens the preview studio.

## QA status (honest)
- Verified by rendered screenshots (resvg) during development: front, ¾, side and back views, face close-ups, several clips at contact frames, and all abilities' VFX for Dracula, Van Helsing, Jiangshi and Nezha.
- **No independent QA agent was available**; scores have not been assigned. Known weaknesses: limb silhouettes are still tube-like in places; hair shapes (Dracula, Nezha) are stylised blocks; hands are simple; the in-browser preview has not been checked across browsers; ribbon segments look faceted at low segment counts.
- The repository checkout provided contained only data records and empty engine folders, so there were no earlier-batch characters/rigs to extend; earlier records were not modified and `registerCharacter()` is backward-compatible.
- Rendering note: when rasterising with resvg, render the full frame and crop (as `build-assets.tsx` does) — resvg-js can abort on masks/filters in tightly cropped viewBoxes. Browsers are unaffected.
