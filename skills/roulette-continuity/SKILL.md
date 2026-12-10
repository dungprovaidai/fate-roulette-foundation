---
name: roulette-continuity
description: Maintain wheel eligibility, selection metadata, debut portraits and historical snapshots; guide a future wheel implementation.
---
# roulette-continuity

Read contracts/wheel.md and data/README.md. Load both role pools, remove duplicates, derive revealed IDs from published visual appearances, resolve approved versioned portrait paths. Use templates/wheel-snapshot.json and wheel-entry.json to freeze the pool per episode, including selections and seed/mode. Validate references, roles, visual status and missing assets. A character introduced in a published part shows its approved portrait in subsequent eligible pools. Drafts and unconfirmed renders never unlock it. If the task is only data preparation, do not implement UI. If asked to build, let the owner's art direction drive implementation; never treat this starter as an existing engine.
