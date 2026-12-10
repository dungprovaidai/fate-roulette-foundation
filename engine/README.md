# engine/ — Fate Roulette shared production kit v1.0

Remotion + React + code-driven 2D/2.5D animation. Art direction is **provisional** until the owner approves it (SERIES.md); no
character identity, publication history or approved asset is created or changed by this kit.

| Folder | Purpose |
|---|---|
| `registry/` | Types, `deriveRevealMap`, `buildPool`, `createSnapshot`, `validateSnapshot`, seeded draw (implements `contracts/wheel.md` + `data/README.md`). `registry.generated.json` is produced by `node scripts/sync-registry.mjs` from `data/`. |
| `wheels/` | `HunterWheel` ("Umbral Maw"), `ProtectorWheel` ("Celestial Aegis"), `WheelStage`, spin kinematics (`planSpin`, `spinAngle`, `pointerDeflection`, `tickFrames`). Consumes a **frozen snapshot**; revealed entries render `portraitPath`, unseen entries render a mystery silhouette (never invented art). |
| `rig/`, `motion/` | `HumanoidRig` (IK legs, pose-history cloth/hair, designs), `SerpentRig`, `WraithRig`; locomotion / combat / pursuit libraries; clip tracks with blends, contact frames and hit-stop. |
| `environments/` | `NeonAlley`, `HauntedForest`, `HollowTemple`: tiled parallax driven by one `scroll` value. |
| `camera/`, `vfx/` | `Camera` (keys, handheld, shakes), atmosphere (rain, fog, particles, light cones, god rays, grain, grade, glitch) and magic (lightning, rune circles, shockwave, impacts, orbs, trails). |
| `audio/`, `subtitles/` | Cue-sheet playback, music bed with speech ducking; phone-safe subtitles with `draft`/`measured` timing flag. |
| `sequences/` | `SeriesOpening`, `CharacterReveal`, `Cliffhanger`, `SeriesEnding`. |
| `episode/` | `EpisodeProduction` JSON schema + `EpisodeTemplate` renderer (shots: opening / wheel / reveal / scene / cliffhanger / ending). |

Workflow for a new episode: copy `templates/episode-production.json`, create the frozen snapshot with `createSnapshot`, write scenes as
data (actors reference clip names in `engine/motion/track.ts`), generate/record real narration, then render and run `skills/video-qa`.
Determinism: no `Math.random`/`Date.now`; all noise is seeded from frame numbers.
