# Mirror Demon — v001 (proposed, unapproved)
What the glass shows is a promise, not a reflection.

- Role: hunter · weapon: Mirrorbrand · 19 clips · 3 signature abilities (proposed lore).
- Entry: `import './index'` registers `mirror-demon`; draw with `drawCharacter(ctx, props)` (see integration-example.tsx).
- Clips: `idle`, `breathe`, `walk`, `run`, `turn`, `alert`, `ready`, `slash`, `crossrend`, `shatterdive`, `dodge`, `defend`, `hit`, `injured`, `clone`, `imprison`, `fragment`, `victory`, `defeat`
- Abilities: `reflection-cloning`, `mirror-imprisonment`, `body-fragmentation`
- Expressions: neutral, angry, fearful, confident, surprised, exhausted, injured, fractured-grin
- Sockets: weaponGrip, weaponBase, weaponTip, weaponMid, handL, bladeFanTip, handR, head, eyes, chest, heart, back, aura, footL, footR
- Assets: portrait.png (1024², transparent, no text), design-sheet.png, metadata.json. Regenerate with `npx tsx scripts/render-assets.ts`.
