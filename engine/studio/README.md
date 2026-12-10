# engine/studio — Character Asset Studio (Batch 02: Cursed Warriors)
Additive, backward-compatible module (nothing in `engine/rig`, `engine/motion`, `engine/registry` was changed except `registry.generated.json` gaining records).
Characters are a 3D skeleton (IK legs/arms, weapon grip lock, saddle mount) projected to 2.5D with painterly cel shading, so front/¾/side/back come from one model.
- `character.ts` — public API: `drawCharacter(ctx, props)`, `getSockets`, `getContactFrames`, registry. Props: id, frame/fps, clip + speed/localTime, x/y/scale, view/facing, expression, weapon, damage, ability, light, visible/opacity.
- `humanoid.ts` (pose + gait + solver), `quadruped.ts` (horse gaits/rear/saddle), `face.ts`, `body.ts`, `hair.ts`, `weaponkit.ts`, `paint.ts` (cel painter).
- Reusable systems: `timewarp.ts` (freeze/rewind/accelerate clip-time remap, bubble, dials, gears), `reflect.ts` (mirror clones, panes, cage, shard fragmentation), `crystal.ts` (faceted mirror material), `fxlib.ts`.
- Determinism: no `Math.random`/`Date.now`; all noise is seeded; cloth/hair use lagged re-evaluation of the clip.
- Rendering without a browser: `scripts/render-assets.ts`, `scripts/qa.ts` (Node + @napi-rs/canvas, dev-only). Preview UI: `production/studio-preview/App.tsx` (Vite + React).
- Portrait: 1024², transparent, no text — `renderPortrait`. Design sheet: `renderDesignSheet`.
All new abilities are recorded as **proposed lore**; no design is approved and no appearance is recorded.
