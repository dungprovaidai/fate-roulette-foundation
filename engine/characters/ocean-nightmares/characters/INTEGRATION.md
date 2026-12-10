# Character packages — integration (Batch 04: kraken · poseidon · boogeyman · toy-general)

Each package lives in `engine/characters/<id>/` (`rig.ts` clips/expressions/abilities · `art.tsx` body · `weapon.tsx` where applicable · `vfx.tsx` signature VFX · `index.ts` public export).
Shared systems: `engine/rig/{vec3,paint,humanoid,humanoidArt,tentacle}`, `engine/motion/clips.ts`, `engine/vfx/{water,ink,swarm}`, `engine/scale/giant.ts`.
No external art, no randomness: everything is a pure function of the props below (frame-driven, seeded hashes only).

```tsx
import { kraken, poseidon, boogeyman, toyGeneral } from '../characters';   // or '../characters/poseidon'
import { worldScale } from '../scale/giant';

// inside a Remotion composition (frame = useCurrentFrame()); the component is an SVG <g> fragment
<svg width={1080} height={1920}>
  <poseidon.Component frame={frame} x={540} y={1500} scale={1.6} yaw={38} facing={1}
    clip="walk" clipStart={0} speed={1} expression="confident" weapon="drawn" damage={0}
    lighting="cinematic" opacity={1} instanceId="hero"
    ability={{ id: 'leviathan-lance', start: 120 }} />
</svg>
```

| Prop | Meaning |
|---|---|
| `frame`, `clip`, `clipStart`, `speed` | local time = `(frame-clipStart)*speed`; looping clips wrap, one-shots hold; 7-frame cross-fade from `idle` |
| `x y scale facing yaw` | ground-anchor placement; yaw 0 front · 38 ¾ · 90 side (faces right) · 180 back |
| `expression` | `neutral angry fearful confident surprised exhausted injured` + one signature state per character |
| `weapon` | `drawn` · `stowed` · `hidden` (Boogeyman: sack open/carried · tied on back · hidden) |
| `damage` | 0..1 procedural wear (cracks, scars, torn cloth, dimmer glow) |
| `ability` | `{id,start,intensity?,target?}` — plays the ability clip and its VFX; `target` is character-local px |
| `lighting` | `neutral` · `cinematic` or a `Lighting` object |
| `instanceId` | required when the same character appears twice in one SVG (unique clip-path ids) |

Metadata and sockets: `pkg.clips` (frames, loop, `contacts`), `pkg.abilities`, `pkg.getSockets(props)` →
weapon grip/contact points (`weapon-tip`, `tip-0..7`…), effect sockets (`hand-l`, `sack-mouth`, `funnel`…) and ground anchors (`ground-*`) in host coordinates;
`pkg.contactFrames(clipId)` → named contact frames for SFX/hit-stop sync.

Scale: `worldScale(pkg, pxPerMeter)` (Kraken 24 m · Boogeyman 3.2 m · Poseidon 2.6 m · Toy General 0.35 m); `krakenTremor(clip, frame)` suggests camera shake on heavy contacts.

Reusable animation systems: `vfx/swarm.tsx` (`SwarmSpec` + `swarmAt` + `SwarmLayer`: summon/form/march/shield/charge/disperse/dismiss for any agent look),
`vfx/water.tsx` (streams, whirlpool, tidal barrier, splash, shock ring, water spear), `vfx/ink.tsx`, `rig/tentacle.ts` (curl/wave chain + FABRIK tip planting).

Repo mapping: `engine/characters/ocean-nightmares/**` → `engine/**` · `src/studio/**` → `production/labs/CharacterStudio/**` · `scripts/{render,qa,build-assets}.tsx` → `scripts/`.
After merging `data/characters/*.json` run `node scripts/sync-registry.mjs` to refresh `engine/registry/registry.generated.json` (`batch04.generated.json` is provided for reference).
Regenerate art: `npx tsx scripts/build-assets.tsx` (refuses to touch a version folder containing `approved.json`). QA gate: `npx tsx scripts/qa.tsx`.
