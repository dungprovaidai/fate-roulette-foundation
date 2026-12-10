# Fate Roulette — character library (Batch 01: Urban Horror)

Code-only, deterministic, frame-driven characters. No Remotion dependency in the core (adapter in `remotion.tsx`).
Preview: `production/labs/CharacterStudio.tsx`. All designs are **proposed / unapproved** (`data/characters/*.json` keep `status: "concept"`).

| id | name | role | package |
|---|---|---|---|
| `kuchisake-onna` | Kuchisake-onna | hunter | `engine/characters/folklore/kuchisake-onna/v001` |
| `blind-hunter` | The Blind Hunter | protector | `engine/characters/folklore/blind-hunter/v001` |
| `ma-da` | Ma Da | hunter | `engine/characters/folklore/ma-da/v001` |
| `thay-phap` | The Exorcist (Thầy pháp) | protector | `engine/characters/folklore/thay-phap/v001` |

## Use in a composition
```tsx
import { Character, getCharacterState } from '../engine/characters';
<svg width={1080} height={1920}>
  <Character id="blind-hunter" frame={frame} startFrame={30} clip="attack1" speed={1} x={540} y={1500} scale={3.2}
    view={90} expression="angry" weapon="drawn" damage={0.2} lighting="cinematic" opacity={1}
    ability={{ id: 'precision-counter', time: frame - 120 }} />
</svg>
// Remotion: import { RemotionCharacter } from '../engine/characters/remotion' (uses useCurrentFrame)
const s = getCharacterState({ id: 'blind-hunter', clip: 'attack1', time: 15, view: 90 });
s.screen.tip; s.sockets; s.contacts; s.groundAnchors; // weapon contact points, effect sockets, contact frames
```
Props: `id, frame/startFrame/time, clip, speed, x, y, scale, view (yaw: 0 front · 40 ¾ · 90 side facing right · 180 back), pitch, expression, weapon (drawn|sheathed|none), damage 0..1, ability {id,time}, lighting (neutral|cinematic|moonlit|object), opacity, visible, fromClip {clip,time,blend} (crossfade), showRig, groundShadow, uid`.
Ground anchor = (x,y). 30 fps. Use a unique `uid` per instance of the same character.

## Package format (`engine/characters/folklore/<id>/<version>/`)
`design.tsx` (geometry, costume, weapon) · `clips.ts` (≥16 clips + expressions) · `abilities.tsx` (≥3 abilities + VFX) · `index.ts` (`character` export: dims, sockets, weapon sockets, portrait framing) · `example.tsx`.
Assets: `assets/characters/<id>/v001/{portrait.png (1024², transparent), design-sheet.png, metadata.json}` (mirrored in `public/assets/…` for `staticFile`).
Standard clip ids: idle, ambient, walk, run, turn, alert, ready, attack1, attack2, attack3, dodge, defend, hit, injured, sig1–sig3, victory, defeat (+ `crawl`, `swim` for Ma Da). Ability ids are in each `metadata.json`.
Rigs: shared skeleton solver (FK spine + wave, 2-bone IK limbs, weapon grip frames) with per-character specialisation (Ma Da: floating root, spine undulation, water-plane `cut`, float channel `c3`, rope-and-hook chain).

## Commands
`npx tsx scripts/render-characters.tsx final` (portraits + design sheets) · `shot|views|frames` (QA renders) · `npx tsx scripts/package-characters.tsx && node scripts/sync-registry.mjs` · `npx tsx scripts/smoke-test.tsx`.
Dev deps added: `tsx`, `sharp` (offline rasteriser only).
