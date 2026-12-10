// Grim Reaper signature abilities (proposed lore, not approved): soul extraction, spectral movement, death mark.
import React from 'react';
import { DEG, TAU, V3, add, clamp, ease, hash, lerp, madd, mul, n1, proj, smooth, v3 } from '../../runtime/core';
import { Glow, Part, pathOf } from '../../runtime/draw';
import { solveHumanoid } from '../../runtime/humanoid';
import { Lightning, Particles, Ribbon, RuneCircle, Shock, TargetProxy, env, flash } from '../../runtime/vfx';
import type { AbilityDef, ResolvedProps } from '../../runtime/types';
import { REAPER_D, REAPER_W, ReaperBuild, SPIRIT, bladeTipOf, buildReaper, reaperPose } from './figure';

export const REAPER_ABILITIES: AbilityDef[] = [
  { id: 'soul-extraction', name: 'Soul Extraction', clip: 'soul_extract', duration: 96, lore: 'proposed', summary: 'A crescent cut passes through the living; the soul is peeled from the body and drawn into the Reaper’s hand.' },
  { id: 'spectral-movement', name: 'Spectral Movement', clip: 'spectral_move', duration: 76, lore: 'proposed', summary: 'The Reaper dissolves into trailing afterimages and drifts across the field without touching the ground.' },
  { id: 'death-mark', name: 'Death Mark', clip: 'death_mark', duration: 92, lore: 'proposed', summary: 'A skeletal finger brands the victim with a ticking sigil that the Reaper can always follow.' },
];

const VIOLET = '#b18aff';
const TARGET = v3(190, 0, 0);

export function reaperVfx(p: ResolvedProps, b: ReaperBuild): { back: React.ReactNode; front: React.ReactNode; ghosts: React.ReactNode } {
  const none = { back: null, front: null, ghosts: null };
  const at = p.abilityT;
  const id = p.ability?.id;
  if (at === null || !id) return none;
  const ctx = b.ctx;
  const g = p.lighting.glow;
  const view = ctx.view;
  const P = (v: V3) => proj(v, view);
  const tgt = add(TARGET, v3(0, 0, 0));
  const tgtFront = P(tgt).d > 0;
  const proxy = (alpha: number, tilt = 0) => (p.targetProxy ? TargetProxy(ctx, tgt, 178, { alpha, tilt }) : null);
  const back: React.ReactNode[] = [];
  const front: React.ReactNode[] = [];
  let ghosts: React.ReactNode = null;

  if (id === 'soul-extraction') {
    const a = at;
    const dying = smooth(40, 84, a);
    const proxyNode = proxy(0.42 * (1 - dying * 0.55), -dying * 14);
    (tgtFront ? front : back).push(<g key="proxy">{proxyNode}</g>);
    // crescent trail from earlier blade tip positions
    const tt = b.pose && p.t;
    if (a > 14 && a < 46) {
      const pts: V3[] = [];
      for (let q = 0; q < 12; q++) {
        const ct = tt - q * 1.15;
        if (ct < 0) break;
        const S2 = solveHumanoid(reaperPose(p, ct), REAPER_D, REAPER_W);
        pts.push(bladeTipOf(S2));
      }
      const al = flash(a, 28, 14);
      if (pts.length > 2) front.push(<g key="trail">{Ribbon(ctx, pts, 11, SPIRIT, 0.55 * al * g)}{Ribbon(ctx, pts, 4, '#eafffb', 0.8 * al, 0.2)}</g>);
    }
    // impact flash on target
    const chest = v3(TARGET.x, 118, 0);
    const cs = P(chest);
    const f = flash(a, 28, 7);
    if (f > 0) front.push(<Glow key="fl" id={`${ctx.uid}sf`} x={cs.x} y={cs.y} r={70 * f} color={SPIRIT} a={0.9 * f} />);
    // soul rising and traveling to the left hand
    if (a > 28) {
      const u = clamp((a - 30) / 52);
      const hand = b.S.haL;
      const sp = (uu: number): V3 => {
        const e = ease.inOutCubic(clamp(uu));
        const base = v3(lerp(chest.x, hand.x, e), lerp(chest.y, hand.y, e) + Math.sin(e * Math.PI) * 34, lerp(chest.z, hand.z, e));
        return add(base, v3(0, 0, Math.sin(uu * 9 + a * 0.12) * 5 * (1 - uu)));
      };
      const head = sp(u);
      const tail: V3[] = [];
      for (let q = 0; q < 9; q++) tail.push(add(sp(Math.max(0, u - q * 0.045)), v3(Math.sin(a * 0.3 + q) * 2 * q * 0.3, -q * 0.5, 0)));
      const hs = P(head);
      const absorb = smooth(0.86, 1, u);
      const sz = 1 - absorb * 0.8;
      // tether from body to soul
      const tether = [chest, ...[0.25, 0.5, 0.75].map((q) => add(sp(u * q), v3(0, 0, Math.sin(a * 0.4 + q * 5) * 3))), head];
      front.push(<g key="soul">
        {Ribbon(ctx, tether, 3.2, SPIRIT, 0.4 * g, 0.5)}
        {Ribbon(ctx, tail.reverse(), 17 * sz, '#cffff4', 0.55, 1)}
        <Glow id={`${ctx.uid}sg`} x={hs.x} y={hs.y} r={42 * sz} color={SPIRIT} a={0.7 * g} />
        <g transform={`translate(${n1(hs.x)} ${n1(hs.y)}) scale(${sz})`}>
          <circle r={9.5} fill="#e9fffb" opacity={0.92} />
          <ellipse cx={-3.2} cy={-1.2} rx={1.7} ry={2.8} fill="#0b3a3a" />
          <ellipse cx={3.2} cy={-1.2} rx={1.7} ry={2.8} fill="#0b3a3a" />
          <ellipse cx={0} cy={4.6} rx={2.3} ry={3.1 + Math.sin(a * 0.7) * 1.1} fill="#0b3a3a" />
        </g>
      </g>);
      front.push(<g key="motes">{Particles(ctx, { origin: chest, count: 40, seed: 11, t: a - 28, spawn: 40, life: 34, speed: 0.9, spread: 0.7, dir: v3(0, 1, 0.1), size: 1.6, color: SPIRIT, color2: '#eafffb', drag: 0.04, a: 0.9 })}</g>);
      if (absorb > 0) {
        const hs2 = P(hand);
        front.push(<g key="abs"><Glow id={`${ctx.uid}ab`} x={hs2.x} y={hs2.y} r={60 * flash(u, 0.96, 0.1) + 10} color={SPIRIT} a={0.85 * absorb} />{Shock(ctx, { center: v3(hand.x, hand.y - 30, hand.z), t: Math.max(0, a - 80), dur: 16, maxR: 34, color: SPIRIT, width: 1.2 })}</g>);
      }
    }
  }

  if (id === 'spectral-movement') {
    const a = at;
    const out: React.ReactNode[] = [];
    for (let q = 1; q <= 4; q++) {
      const ct = p.t - q * 3.2;
      if (ct < 0 || p.t > 70) continue;
      const pose = reaperPose(p, ct);
      const gb = buildReaper({ ...p, ability: null, abilityT: null, uid: p.uid + 'g' + q }, pose);
      const fade = 0.34 - q * 0.062;
      out.push(<g key={q} opacity={Math.max(0, fade) * (1 - (pose.ghost ?? 1) * 0.35)} filter={`url(#${ctx.uid}gh)`}>{gb.parts.sort((x: Part, y: Part) => x.d - y.d).map((pt: Part, i: number) => <React.Fragment key={i}>{pt.el}</React.Fragment>)}</g>);
    }
    ghosts = (
      <g>
        <defs>
          <filter id={`${ctx.uid}gh`} x="-30%" y="-30%" width="160%" height="160%">
            <feColorMatrix type="matrix" values="0.15 0.2 0.2 0 0.04  0.25 0.55 0.35 0 0.28  0.35 0.55 0.6 0 0.34  0 0 0 1 0" />
          </filter>
        </defs>
        {out}
      </g>
    );
    const gp = v3(0, 0, 0);
    const rx = b.pose.rx;
    back.push(<g key="rings">{Shock(ctx, { center: v3(gp.x, 0, 0), t: a - 14, dur: 18, maxR: 70, color: SPIRIT, width: 1.4 })}{Shock(ctx, { center: v3(142, 0, 0), t: a - 44, dur: 20, maxR: 70, color: SPIRIT, width: 1.4 })}</g>);
    const motion = clamp(Math.abs(rx) / 20) * (a < 50 ? 1 : 0.4);
    front.push(<g key="streams">
      {Particles(ctx, { origin: v3(rx - 10, 120, 0), count: 70, seed: 5, t: a, spawn: 60, life: 22, speed: 0.6, spread: 1.4, dir: v3(-1, 0.1, 0), size: 1.8, color: SPIRIT, color2: '#e8fffa', streak: 3, drag: 0.05, a: 0.9 * motion, cone: 1.3 })}
      {Particles(ctx, { origin: v3(rx, 40, 0), count: 36, seed: 17, t: a, spawn: 60, life: 30, speed: 0.4, spread: 1, dir: v3(-0.6, 0.6, 0), size: 3.2, color: '#78f0dc', grav: -0.01, drag: 0.04, a: 0.45 * motion })}
    </g>);
    const flashA = flash(a, 16, 5) + flash(a, 46, 6);
    if (flashA > 0) {
      const gs = P(v3(rx, 130, 0));
      front.push(<Glow key="flash" id={`${ctx.uid}smf`} x={gs.x} y={gs.y} r={110} color={SPIRIT} a={0.5 * flashA} />);
    }
  }

  if (id === 'death-mark') {
    const a = at;
    const chain = clamp((a - 14) / 18);
    const sigil = clamp((a - 34) / 22);
    const pulse = 0.75 + 0.25 * Math.sin(a * 0.35);
    const keep = 1 - smooth(p.abilityDef ? p.abilityDef.duration + 50 : 140, (p.abilityDef?.duration ?? 92) + 90, a);
    const mk = sigil * keep;
    // ground circle
    if (mk > 0) back.push(<g key="rc">{RuneCircle(ctx, { center: v3(TARGET.x, 0.5, 0), r: 76 * ease.outCubic(sigil), t: a, color: VIOLET, alpha: 0.9 * mk * g, spin: 0.018, glyphs: 14, width: 1.1 })}<Glow id={`${ctx.uid}rg`} x={P(v3(TARGET.x, 2, 0)).x} y={P(v3(TARGET.x, 2, 0)).y} r={86 * sigil} color="#7b4cff" a={0.28 * mk} /></g>);
    (tgtFront ? front : back).push(<g key="proxy">{proxy(0.42)}</g>);
    // chain of light from hand to target chest
    const hand = b.S.haL;
    const chest = v3(TARGET.x, 120, 0);
    if (chain > 0 && a < 60) {
      const hs = P(hand), cs = P(chest);
      const end = { x: lerp(hs.x, cs.x, ease.outCubic(chain)), y: lerp(hs.y, cs.y, ease.outCubic(chain)) };
      front.push(<g key="chain"><Lightning a={hs} b={end} seed={7} t={a} color={VIOLET} core="#f4e9ff" width={1.5} jag={9} branches={1} alpha={0.9 * (1 - smooth(48, 60, a))} flick={2} /></g>);
      front.push(<Glow key="hg" id={`${ctx.uid}hg2`} x={hs.x} y={hs.y} r={22 + 8 * chain} color={VIOLET} a={0.7 * g} />);
    }
    if (mk > 0) {
      const top = P(v3(TARGET.x, 222 + Math.sin(a * 0.1) * 4, 0));
      const R = 24;
      const sc = ease.outBack(sigil);
      const ticks: string[] = [];
      for (let i = 0; i < 16; i++) {
        const an = (i / 16) * TAU + a * 0.02;
        const r0 = R * 1.05, r1 = R * (i % 4 === 0 ? 1.34 : 1.2);
        ticks.push(`M${n1(Math.cos(an) * r0)} ${n1(Math.sin(an) * r0)}L${n1(Math.cos(an) * r1)} ${n1(Math.sin(an) * r1)}`);
      }
      front.push(<g key="mark" transform={`translate(${n1(top.x)} ${n1(top.y)}) scale(${sc})`} opacity={mk}>
        <Glow id={`${ctx.uid}mg`} x={0} y={0} r={58} color="#8b4dff" a={0.55 * pulse * g} />
        <circle r={R} fill="#1a0a33" fillOpacity={0.78} stroke={VIOLET} strokeWidth={1.6} />
        <circle r={R * 0.86} fill="none" stroke={VIOLET} strokeWidth={0.6} strokeDasharray="3 2.4" />
        <path d={ticks.join('')} stroke={VIOLET} strokeWidth={1.1} strokeLinecap="round" />
        <g stroke="#f4e9ff" strokeWidth={1.3} fill="#f1e6ff" strokeLinejoin="round">
          <path d="M-10 -1.5C-10 -10 10 -10 10 -1.5C10 3 7 5 6 6.5H-6C-7 5 -10 3 -10 -1.5Z" fill="#f1e6ff" fillOpacity={0.92} stroke="none" />
          <ellipse cx={-4.2} cy={-1.8} rx={2.6} ry={3.2} fill="#1a0a33" stroke="none" />
          <ellipse cx={4.2} cy={-1.8} rx={2.6} ry={3.2} fill="#1a0a33" stroke="none" />
          <path d="M0 1.4L-1.4 4H1.4Z" fill="#1a0a33" stroke="none" />
          <path d="M-4.5 6.6V9.6M-1.5 6.6V10M1.5 6.6V10M4.5 6.6V9.6" stroke="#f1e6ff" fill="none" />
        </g>
        <path d={`M${-R * 0.6} ${R * 0.62}L${R * 0.6} ${R * 0.62}`} stroke={VIOLET} strokeWidth={0.8} />
      </g>);
      front.push(<g key="embers">{Particles(ctx, { origin: v3(TARGET.x, 4, 0), count: 36, seed: 23, t: a - 34, spawn: 120, life: 46, speed: 0.55, spread: 1.1, dir: v3(0, 1, 0), size: 1.5, color: VIOLET, color2: '#ffffff', drag: 0.03, a: 0.85 * mk, cone: 1.2 })}</g>);
      const f = flash(a, 36, 8);
      if (f > 0) front.push(<g key="slam">{Shock(ctx, { center: v3(TARGET.x, 0.5, 0), t: a - 34, dur: 22, maxR: 120, color: VIOLET, width: 1.6 })}</g>);
    }
    void hash; void madd; void mul; void DEG; void env; void pathOf;
  }

  return { back: <g>{back}</g>, front: <g>{front}</g>, ghosts };
}
