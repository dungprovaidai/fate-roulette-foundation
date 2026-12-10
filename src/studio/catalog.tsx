import { useEffect, useRef, type ReactNode } from 'react';
import { registry } from '../../engine/registry/registry';
import { CHARACTERS as folklore } from '../../engine/characters/folklore/registry';
import { CharacterSvg as FolkloreSvg } from '../../engine/characters/folklore/core/CharacterView';
import type { ExprId } from '../../engine/characters/folklore/core/types';
import '../../assets/characters/index';
import { drawCharacter, listCharacters, type CharacterModule as CanvasCharacter } from '../../engine/studio/character';
import { characters as mythic, renderCharacter } from '../../engine/characters/mythic-beasts';
import { BATCH_04 as ocean } from '../../engine/characters/ocean-nightmares/characters';
import { camBox } from '../../engine/characters/ocean-nightmares/characters/sheets';
import { CHARACTERS as death } from '../../engine/characters/death-thunder/characters';
import { CharacterView as DeathCharacterView } from '../../engine/characters/death-thunder/runtime/runtime';
import { BATCH_06 as undead } from '../../engine/characters/undead-hunters/registry';
import { CharacterSVG as UndeadSvg } from '../../engine/characters/undead-hunters/character/runtime';
import type { ExpressionId } from '../../engine/characters/undead-hunters/core/types';

export const BATCHES = {
  folklore: 'Dân gian & trừ tà',
  'cursed-warriors': 'Chiến binh & lời nguyền',
  'mythic-beasts': 'Quái vật & huyền thoại',
  'ocean-nightmares': 'Đại dương & ác mộng',
  'death-thunder': 'Tử thần & sấm sét',
  'undead-hunters': 'Bất tử & thợ săn',
};

interface Clip { id: string; label: string; frames: number; loop: boolean }
interface Ability { id: string; label: string; frames: number }
export interface PreviewProps {
  frame: number;
  view: number;
  zoom: number;
  expression: string;
  weapon: string;
  damage: number;
  lighting: 'cinematic' | 'neutral';
  showRig: boolean;
  clip: string;
  ability: string | null;
}
export interface StudioCharacter {
  id: string;
  batch: keyof typeof BATCHES;
  defaultClip: string;
  clips: Clip[];
  abilities: Ability[];
  expressions: string[];
  weapons: string[];
  render: (props: PreviewProps) => ReactNode;
}

function CanvasPreview({ character, props: p }: { character: CanvasCharacter; props: PreviewProps }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, 1000, 1000);
    drawCharacter(g, {
      characterId: character.id, frame: p.frame, x: 500, y: 870,
      scale: 690 / Math.max(210, character.height) * p.zoom,
      view: 90 - p.view, expression: p.expression, weapon: p.weapon as 'drawn' | 'sheathed' | 'hidden',
      damage: p.damage, light: { preset: p.lighting }, rig: p.showRig,
      clip: p.ability ? undefined : p.clip, ability: p.ability ? { id: p.ability, startFrame: 0 } : null,
    });
  }, [character, p]);
  return <canvas ref={ref} width={1000} height={1000} aria-label={`Xem trước ${character.name}`} />;
}

export const studioCharacters: StudioCharacter[] = [
  ...Object.values(folklore).map((d): StudioCharacter => ({
    id: d.meta.id, batch: 'folklore', defaultClip: d.defaultClip,
    clips: d.clipOrder.map((id) => ({ id, label: d.clips[id].label, frames: d.clips[id].dur, loop: d.clips[id].loop })),
    abilities: d.abilityOrder.map((id) => ({ id, label: d.abilities[id].nameVi || d.abilities[id].name, frames: d.abilities[id].dur })),
    expressions: Object.keys(d.expressions), weapons: d.weaponStates,
    render: (p) => {
      const h = d.meta.height * 1.38 / p.zoom;
      return <FolkloreSvg id={d.meta.id} width={1000} height={1000} viewBox={`${-h / 2} ${-d.meta.height * 0.53 - h / 2} ${h} ${h}`}
        frame={p.frame} clip={p.clip} view={p.view} expression={p.expression as ExprId} weapon={p.weapon as 'drawn' | 'sheathed' | 'none'}
        damage={p.damage} lighting={p.lighting} showRig={p.showRig} ability={p.ability ? { id: p.ability, time: p.frame } : null} uid="studio" />;
    },
  })),
  ...listCharacters().map((d): StudioCharacter => ({
    id: d.id, batch: 'cursed-warriors', defaultClip: d.defaultClip,
    clips: d.clips.map((c) => ({ id: c.id, label: c.label, frames: c.dur * 30, loop: c.loop })),
    abilities: d.abilities.map((a) => ({ id: a.id, label: a.name, frames: a.duration * 30 })),
    expressions: d.expressions, weapons: ['drawn', 'sheathed', 'hidden'],
    render: (p) => <CanvasPreview character={d} props={p} />,
  })),
  ...Object.values(mythic).map((d): StudioCharacter => ({
    id: d.meta.id, batch: 'mythic-beasts', defaultClip: d.defaultClip,
    clips: d.clips.map((c) => ({ id: c.id, label: c.label, frames: c.frames, loop: c.loop })),
    abilities: d.abilities.map((a) => ({ id: a.id, label: a.label, frames: a.frames })),
    expressions: Object.keys(d.expressions), weapons: ['drawn', 'stowed', 'none'],
    render: (p) => <svg viewBox="0 0 1000 1000" aria-label={d.meta.name} dangerouslySetInnerHTML={{ __html: renderCharacter(d, {
      frame: p.frame, clip: p.clip, facing: p.view, expression: p.expression, weapon: p.weapon as 'drawn' | 'stowed' | 'none',
      damage: p.damage, lighting: p.lighting, rig: p.showRig, position: { x: 500, y: 870 }, scale: 690 / d.stage.height * p.zoom,
      ability: p.ability ? { id: p.ability, startFrame: 0 } : null, uid: 'studio',
    }) }} />,
  })),
  ...ocean.map((d): StudioCharacter => ({
    id: d.id, batch: 'ocean-nightmares', defaultClip: 'idle', clips: d.clips,
    abilities: d.abilities.map((a) => ({ id: a.id, label: a.label, frames: a.frames })),
    expressions: d.expressions, weapons: ['drawn', 'stowed', 'hidden'],
    render: (p) => <svg viewBox={camBox({ ...d.cams.full, h: d.cams.full.h / p.zoom })} aria-label={d.name}>
      <d.Component frame={p.frame} clip={p.clip} yaw={p.view} expression={p.expression} weapon={p.weapon as 'drawn' | 'stowed' | 'hidden'}
        damage={p.damage} lighting={p.lighting} showRig={p.showRig} showSockets={p.showRig} instanceId="studio"
        ability={p.ability ? { id: p.ability, start: 0 } : null} />
    </svg>,
  })),
  ...death.map((d): StudioCharacter => ({
    id: d.id, batch: 'death-thunder', defaultClip: d.defaultClip,
    clips: Object.values(d.clips).map((c) => ({ id: c.id, label: c.label, frames: c.duration, loop: c.loop })),
    abilities: d.abilities.map((a) => ({ id: a.id, label: a.name, frames: a.duration })),
    expressions: d.expressions, weapons: Object.keys(d.weaponStates),
    render: (p) => {
      const span = 1000 / p.zoom;
      return <svg viewBox={`${d.focus.cx * d.fitScale - span / 2} ${d.focus.cy * d.fitScale - span / 2} ${span} ${span}`} aria-label={d.name}>
        <DeathCharacterView module={d} frame={p.frame} scale={d.fitScale} clip={p.ability ? d.abilities.find((a) => a.id === p.ability)?.clip : p.clip} view={p.view} expression={p.expression}
          weapon={p.weapon as 'drawn' | 'stowed' | 'absent'} damage={p.damage} lighting={p.lighting} showRig={p.showRig}
          ability={p.ability ? { id: p.ability, startFrame: 0 } : null} />
      </svg>;
    },
  })),
  ...undead.map((d): StudioCharacter => ({
    id: d.id, batch: 'undead-hunters', defaultClip: d.defaultClip,
    clips: d.clipOrder.map((id) => ({ id, label: d.clips[id].label, frames: d.clips[id].dur * 30, loop: d.clips[id].loop })),
    abilities: Object.values(d.abilities).map((a) => ({ id: a.id, label: a.label, frames: a.dur * 30 })),
    expressions: Object.keys(d.expressions), weapons: ['drawn', 'sheathed', 'alt'],
    render: (p) => {
      const h = d.P.height * 1.4 / p.zoom;
      return <UndeadSvg id={d.id} width={1000} height={1000} viewBox={`${-h / 2} ${-d.P.height * 0.52 - h / 2} ${h} ${h}`}
        frame={p.frame} clip={p.clip} yaw={p.view} expression={p.expression as ExpressionId} weapon={p.weapon as 'drawn' | 'sheathed' | 'alt'}
        damage={p.damage} lighting={p.lighting} showRig={p.showRig} ability={p.ability ? { id: p.ability, startFrame: 0 } : null} uid="studio" />;
    },
  })),
];

export const characterRecords = new Map(registry.characters.map((c) => [c.id, c]));
