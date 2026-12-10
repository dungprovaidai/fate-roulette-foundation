# sun-wukong v001 — integration
```tsx
import { sunWukong } from './index';           // CharacterDef (clips, abilities, expressions, sockets)
import { renderCharacter, characterState } from '../../core/render';
const svg = renderCharacter(sunWukong, { frame, clip: 'idle', facing: 'right', position: { x: 540, y: 1500 }, scale: 4 });
const sockets = characterState(sunWukong, { frame, clip: 'idle' }).sockets; // weapon_tip, fx_eyes, ground_l …
```
See `meta.json` under assets/characters/sun-wukong/v001 for clips, abilities, contacts and sockets. Design: proposed, not approved.
