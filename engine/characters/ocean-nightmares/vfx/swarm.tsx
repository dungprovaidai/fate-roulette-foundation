// Reusable swarm-command animation: a deterministic crowd of agents that can be summoned, formed up, marched,
// shielded, sent charging and dismissed by a timeline of commands. The visual of one agent is supplied by the caller,
// so the same system drives toy soldiers, shadow-hands, ink spawn, fish schools, etc.
import React from 'react';
import { TAU, clamp, ease, hash } from '../../../core/math';

export type Formation = 'column' | 'line' | 'phalanx' | 'wedge' | 'circle' | 'arc' | 'testudo' | 'scatter';
export type CommandType = 'summon' | 'form' | 'march' | 'shield' | 'charge' | 'disperse' | 'dismiss';
export interface SwarmCommand {
  at: number;            // frame the command begins
  dur: number;           // frames to complete the movement
  type: CommandType;
  formation?: Formation;
  to?: { x: number; y: number };   // anchor (leader) position
  stagger?: number;      // per-agent delay in frames
}
export interface SwarmSpec {
  count: number;
  seed: number;
  origin: { x: number; y: number };
  formation: Formation;
  spacing: number;
  /** +1 agents face screen-right, -1 left */
  facing: 1 | -1;
  commands: SwarmCommand[];
}
export type AgentMode = 'unborn' | 'summon' | 'idle' | 'march' | 'charge' | 'shield' | 'scatter' | 'dismiss' | 'gone';
export interface AgentState { i: number; x: number; y: number; lift: number; scale: number; opacity: number; facing: 1 | -1; phase: number; mode: AgentMode; p: number; speed: number }

export function slot(f: Formation, i: number, n: number, sp: number, seed: number, facing: number) {
  const mid = (n - 1) / 2;
  let x = 0, y = 0;
  switch (f) {
    case 'column': x = -i * sp; break;
    case 'line': y = (i - mid) * sp * 0.62; x = Math.abs(i - mid) * -sp * 0.08; break;
    case 'phalanx': case 'testudo': { const rows = Math.max(2, Math.round(Math.sqrt(n / 1.6))); const k = f === 'testudo' ? 0.72 : 1; x = -Math.floor(i / rows) * sp * 0.9 * k; y = ((i % rows) - (rows - 1) / 2) * sp * 0.62 * k; break; }
    case 'wedge': { let r = 0, c = i; while (c > r) { c -= r + 1; r++; } x = -r * sp * 0.95; y = (c - r / 2) * sp * 0.62; break; }
    case 'circle': { const a = (i / n) * TAU; x = Math.cos(a) * sp * n * 0.16; y = Math.sin(a) * sp * n * 0.075; break; }
    case 'arc': { const a = -1.25 + (2.5 * i) / Math.max(1, n - 1); x = Math.cos(a) * sp * n * 0.2; y = Math.sin(a) * sp * n * 0.13; break; }
    case 'scatter': { const a = hash(seed + i * 3) * TAU, r = Math.sqrt(hash(seed + i * 7 + 1)) * sp * n * 0.22; x = Math.cos(a) * r - sp * 2; y = Math.sin(a) * r * 0.45; break; }
  }
  return { x: x * facing, y };
}

/** Deterministic state of every agent at `frame`. */
export function swarmAt(spec: SwarmSpec, frame: number): AgentState[] {
  const out: AgentState[] = [];
  const cmds = [...spec.commands].sort((a, b) => a.at - b.at);
  const firstSummon = cmds.find((c) => c.type === 'summon');
  for (let i = 0; i < spec.count; i++) {
    let pos = { x: spec.origin.x + slot(spec.formation, i, spec.count, spec.spacing, spec.seed, spec.facing).x, y: spec.origin.y + slot(spec.formation, i, spec.count, spec.spacing, spec.seed, spec.facing).y };
    let mode: AgentMode = firstSummon ? 'unborn' : 'idle';
    let p = 0, speed = 0, scale = 1, opacity = firstSummon ? 0 : 1, lift = 0;
    let anchor = { ...spec.origin };
    let form: Formation = spec.formation;
    let dismissed = false;
    for (const c of cmds) {
      if (frame < c.at) break;
      const stagger = (c.stagger ?? 2) * i;
      const t0 = c.at + stagger;
      const k = clamp((frame - t0) / Math.max(1, c.dur));
      if (c.to) anchor = { ...c.to };
      if (c.formation) form = c.formation;
      const s = slot(form, i, spec.count, spec.spacing, spec.seed, spec.facing);
      const target = { x: anchor.x + s.x, y: anchor.y + s.y };
      if (c.type === 'summon') {
        pos = target; p = k; mode = k >= 1 ? 'idle' : 'summon';
        const e = ease.outBack(clamp((frame - t0) / Math.max(1, c.dur)));
        scale = e; opacity = clamp((frame - t0) / 6); lift = (1 - ease.outCubic(k)) * 46;
      } else if (c.type === 'dismiss') {
        p = k; mode = k >= 1 ? 'gone' : 'dismiss'; opacity = 1 - k; scale = 1 - k * 0.5; lift = k * 30; dismissed = true;
      } else {
        const e = c.type === 'charge' ? ease.inCubic(k) : ease.inOutQuad(k);
        const dx = target.x - pos.x, dy = target.y - pos.y;
        const dd = Math.hypot(dx, dy);
        const np = { x: pos.x + dx * e, y: pos.y + dy * e };
        speed = k > 0 && k < 1 ? (dd / Math.max(1, c.dur)) * (c.type === 'charge' ? 2.2 : 1) : 0;
        mode = k >= 1 ? (c.type === 'shield' ? 'shield' : c.type === 'disperse' ? 'scatter' : 'idle') : c.type === 'charge' ? 'charge' : c.type === 'shield' ? 'shield' : c.type === 'disperse' ? 'scatter' : 'march';
        if (k >= 1) pos = target; else pos = np;
        if (c.type === 'shield') p = k; else p = k;
        if (c.type === 'charge' && k > 0 && k < 1) lift = Math.abs(Math.sin(k * TAU * 3)) * 6;
        dismissed = false;
      }
    }
    void dismissed;
    out.push({ i, x: pos.x, y: pos.y, lift, scale, opacity, facing: spec.facing, phase: frame * (0.34 + speed * 0.02) + i * 1.7, mode, p, speed });
  }
  return out.filter((a) => a.mode !== 'gone' && a.mode !== 'unborn');
}

/** Depth-sorted render of a swarm. `renderAgent` draws one agent at the local origin (feet on y=0). */
export const SwarmLayer: React.FC<{ spec: SwarmSpec; frame: number; renderAgent: (a: AgentState) => React.ReactNode; offset?: { x: number; y: number } }> = ({ spec, frame, renderAgent, offset = { x: 0, y: 0 } }) => {
  const agents = swarmAt(spec, frame).sort((a, b) => a.y - b.y);
  return (
    <g>
      {agents.map((a) => (
        <g key={a.i} transform={`translate(${a.x + offset.x} ${a.y + offset.y - a.lift}) scale(${a.scale * a.facing} ${a.scale})`} opacity={a.opacity}>
          {renderAgent(a)}
        </g>
      ))}
    </g>
  );
};
