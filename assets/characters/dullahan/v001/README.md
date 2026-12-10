# Dullahan — v001 (proposed, unapproved)
The headless rider who calls your name — and the road itself answers.

- Role: hunter · weapon: Hearse-Toll · 23 clips · 3 signature abilities (proposed lore).
- Entry: `import './index'` registers `dullahan`; draw with `drawCharacter(ctx, props)` (see integration-example.tsx).
- Clips: `idle`, `breathe`, `walk`, `run`, `turn`, `alert`, `ready`, `slash`, `backslash`, `cleave`, `dodge`, `defend`, `hit`, `injured`, `gaze`, `victory`, `mount_idle`, `mount_walk`, `mount_gallop`, `mount_charge`, `mount_slash`, `mount_rear`, `summon`
- Abilities: `spectral-charge`, `cursed-gaze`, `ghost-cavalry`
- Expressions: neutral, angry, fearful, confident, surprised, exhausted, injured, hollow-grin
- Sockets: weaponGrip, weaponBase, weaponTip, weaponBlade, handL, handR, head, headEyes, chest, back, neckVoid, aura, footL, footR
- Assets: portrait.png (1024², transparent, no text), design-sheet.png, metadata.json. Regenerate with `npx tsx scripts/render-assets.ts`.
