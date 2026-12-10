// Public runtime: resolves frame-driven props and renders any CharacterModule as a plain SVG <g>.
// No wall-clock time, no unseeded randomness: identical props always produce identical output.
import React, { useId } from 'react';
import { clamp, wrap } from './core';
import { GroundShadow } from './draw';
import { resolveLighting } from './style';
import type { CharacterModule, CharacterProps, RenderOutput, ResolvedProps } from './types';

export function resolveProps(m: CharacterModule, p: CharacterProps, uid = 'c'): ResolvedProps {
  const clipDef = m.clips[p.clip ?? m.defaultClip] ?? m.clips[m.defaultClip];
  const speed = p.speed ?? 1;
  const raw = (p.frame - (p.clipStartFrame ?? 0)) * speed;
  const t = clipDef.loop ? wrap(raw, clipDef.duration) : clamp(raw, 0, clipDef.duration);
  const abilityDef = p.ability ? m.abilities.find((a) => a.id === p.ability!.id) ?? null : null;
  const aT = p.ability ? p.frame - p.ability.startFrame : null;
  return {
    frame: p.frame, fps: p.fps ?? 30, x: p.x ?? 0, y: p.y ?? 0, scale: p.scale ?? 1, view: p.view ?? 45,
    clip: clipDef.id, clipStartFrame: p.clipStartFrame ?? 0, speed,
    expression: p.expression && m.expressions.includes(p.expression) ? p.expression : m.expressions[0],
    weapon: p.weapon ?? 'drawn', damage: clamp(p.damage ?? 0), ability: p.ability ?? null,
    abilityT: aT !== null && aT >= 0 ? aT : null, abilityDef,
    lighting: resolveLighting(p.lighting), opacity: p.opacity ?? 1, visible: p.visible ?? true,
    showRig: p.showRig ?? false, showSockets: p.showSockets ?? false, groundShadow: p.groundShadow ?? true,
    targetProxy: p.targetProxy ?? true, extra: p.extra ?? {}, t, clipDef, uid,
  };
}

export const evaluateCharacter = (m: CharacterModule, p: CharacterProps): RenderOutput => m.render(resolveProps(m, p, 'eval'));
/** Sockets (weapon contact, effects, ground anchors) in rig units relative to the character ground anchor (y down). */
export const getSockets = (m: CharacterModule, p: CharacterProps) => evaluateCharacter(m, p).sockets;

export function CharacterView({ module: m, ...p }: { module: CharacterModule } & CharacterProps) {
  const uid = 'u' + useId().replace(/[^a-zA-Z0-9]/g, '');
  if (p.visible === false) return null;
  const rp = resolveProps(m, p, uid);
  const out = m.render(rp);
  const hs = Math.max(0.2, m.heightCm * 0.0035);
  return (
    <g transform={`translate(${rp.x} ${rp.y}) scale(${rp.scale})`} opacity={rp.opacity} data-character={m.id} data-clip={rp.clip}>
      {rp.groundShadow && out.ground && <GroundShadow rx={out.ground.rx} ry={out.ground.ry} />}
      {out.node}
      {rp.showRig && (
        <g pointerEvents="none">
          {out.rig.bones.map((b, i) => <line key={i} x1={b[0]} y1={b[1]} x2={b[2]} y2={b[3]} stroke="#39f0ff" strokeWidth={hs} strokeLinecap="round" opacity={0.9} />)}
          {out.rig.joints.map((j, i) => <circle key={i} cx={j[0]} cy={j[1]} r={hs * 1.8} fill="#ff4fd8" stroke="#10051a" strokeWidth={hs * 0.4} />)}
        </g>
      )}
      {(rp.showSockets || rp.showRig) && (
        <g pointerEvents="none">
          {out.sockets.map((s) => (
            <g key={s.id} transform={`translate(${s.x} ${s.y}) rotate(45)`}>
              <rect x={-hs * 2} y={-hs * 2} width={hs * 4} height={hs * 4} fill="none" stroke={s.kind === 'weapon-contact' ? '#ff5a5a' : s.kind === 'ground' ? '#6dff8a' : s.kind === 'body' ? '#ffd24a' : '#7ad7ff'} strokeWidth={hs * 0.7} />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}
