// Declarative scene renderer: environment + actors + camera + VFX from a SceneSpec (pure JSON).
import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Camera } from '../camera/Camera';
import { Environment, defaultGround } from '../environments/scenes';
import { HumanoidActor } from '../rig/Actor';
import { viewerDesign, wardenStandIn, toScreen } from '../rig/HumanoidRig';
import { computeSkeleton, propPoint } from '../rig/skeleton';
import { SerpentRig, WraithRig } from '../rig/CreatureRig';
import { trackPoseFn } from '../motion/track';
import { hitStop } from '../motion/combat';
import { ColorGrade, Flash, Fog, GlitchWrap, GodRays, Grain, LightCone, Particles, PointLight, Rain, Vignette } from '../vfx/atmosphere';
import { EnergyOrb, ImpactBurst, Lightning, RuneCircle, Shockwave, Trail } from '../vfx/magic';
import { ease, keyframes, prog, Vec } from '../core/math';
import { W, H } from '../theme';
import type { ActorSpec, Keys, SceneSpec, VfxSpec } from './types';

const K = (v: number | Keys | undefined, f: number, d = 0, e = ease.inOutCubic) => (v === undefined ? d : typeof v === 'number' ? v : keyframes(f, v, e));

export const SceneShot: React.FC<{ scene: SceneSpec; dur: number }> = ({ scene, dur }) => {
  const frame = useCurrentFrame();
  const groundY = scene.env.groundY ?? defaultGround[scene.env.kind];
  const actors = scene.actors;
  const byId = Object.fromEntries(actors.map((a) => [a.id, a]));
  const designs = { viewer: viewerDesign, warden: wardenStandIn };

  const poseFns = useMemo(() => Object.fromEntries(actors.filter((a) => a.kind === 'humanoid').map((a) => [a.id, trackPoseFn(a.track ?? [{ clip: 'idle', from: 0 }])])), [actors]);
  const timeOf = (a: ActorSpec, f: number) => (a.hitStop ? hitStop(f, a.hitStop) : f);
  const placement = (a: ActorSpec, f: number) => ({ x: K(a.x, f, 540), y: a.y ?? groundY + 24, scale: a.scale ?? 1.2, facing: (a.facing ?? 1) as 1 | -1 });

  // scroll integral (px at depth 1) so parallax matches foot speed exactly
  const scrollTable = useMemo(() => {
    const s = scene.scroll;
    const arr = new Float64Array(dur + 2);
    let acc = s?.start ?? 0;
    for (let f = 0; f <= dur + 1; f++) {
      arr[f] = acc;
      let speed = 0;
      if (s?.mode === 'track' && s.actor) {
        const a = byId[s.actor];
        const fn = poseFns[s.actor];
        if (a && fn) speed = fn(timeOf(a, f)).v * (a.scale ?? 1.2) * (s.mult ?? 1);
      } else if (s?.mode === 'keys' && s.keys) speed = keyframes(f, s.keys, ease.linear);
      acc += speed;
    }
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, dur]);
  const scrollAt = (f: number) => scrollTable[Math.max(0, Math.min(dur + 1, Math.round(f)))] ?? 0;
  const scroll = scrollAt(frame);

  const humanoidScreen = (a: ActorSpec, f: number) => {
    const pl = placement(a, f);
    const sk = computeSkeleton(poseFns[a.id](timeOf(a, f)));
    return { pl, sk };
  };
  const attachPoint = (v: VfxSpec, f: number): { p: Vec; ang: number } | null => {
    if (!v.attach) return null;
    const a = byId[v.attach.actor];
    if (!a || a.kind !== 'humanoid') return null;
    const { pl, sk } = humanoidScreen(a, f);
    const pt = v.attach.point === 'prop' ? propPoint(sk, v.attach.len ?? 40) : v.attach.point === 'head' ? sk.head : v.attach.point === 'chest' ? sk.spine : sk.pelvis;
    const rad = (sk.propAngle * Math.PI) / 180;
    return { p: toScreen(pt, pl), ang: (Math.atan2(Math.cos(rad), pl.facing * Math.sin(rad)) * 180) / Math.PI };
  };

  const renderVfx = (v: VfxSpec, i: number) => {
    const from = v.from ?? 0;
    const to = v.to ?? dur;
    if (frame < from || frame >= to) return null;
    const pr = (v.props ?? {}) as Record<string, any>;
    const att = attachPoint(v, frame);
    switch (v.type) {
      case 'rain': return <Rain key={i} {...pr} />;
      case 'fog': return <Fog key={i} {...pr} />;
      case 'particles': return <Particles key={i} {...pr} />;
      case 'godrays': return <GodRays key={i} {...pr} />;
      case 'pointLight': return <PointLight key={i} x={pr.x} y={pr.y} {...pr} />;
      case 'lightCone': return att ? <LightCone key={i} origin={att.p} angle={att.ang + (pr.angOff ?? 0)} {...pr} /> : null;
      case 'lightning': return <Lightning key={i} at={from} from={pr.from} to={pr.to} {...pr} />;
      case 'runeCircle': return <RuneCircle key={i} cx={pr.cx} cy={pr.cy} r={pr.r} {...pr} progress={prog(frame, from, pr.drawDur ?? 30, ease.outCubic)} />;
      case 'shockwave': return <Shockwave key={i} at={from} x={pr.x} y={pr.y} {...pr} />;
      case 'impact': return <ImpactBurst key={i} at={from} x={pr.x} y={pr.y} {...pr} />;
      case 'flash': return <Flash key={i} at={from} {...pr} />;
      case 'orb': return att ? <EnergyOrb key={i} x={att.p.x} y={att.p.y} {...pr} /> : null;
      case 'trail': {
        if (!v.attach) return null;
        const a = byId[v.attach.actor];
        if (!a) return null;
        const pts: Vec[] = Array.from({ length: pr.n ?? 9 }, (_, k) => {
          const { pl, sk } = humanoidScreen(a, frame - k * (pr.step ?? 0.7));
          return toScreen(propPoint(sk, v.attach!.len ?? 240), { ...pl, x: placement(a, frame).x });
        });
        return <Trail key={i} points={pts} color={pr.color} width={pr.width} opacity={pr.opacity} />;
      }
      default: return null;
    }
  };

  const renderActor = (a: ActorSpec) => {
    if (a.kind === 'humanoid') {
      const pl = placement(a, frame);
      return (
        <HumanoidActor key={a.id} design={designs[a.design ?? 'viewer']} poseAt={poseFns[a.id]} t={timeOf(a, frame)} prop={a.prop ?? 'none'} rim={a.rim} expression={undefined} glowUnder={a.glowUnder} {...pl} />
      );
    }
    const fol = a.follow ? byId[a.follow] : undefined;
    const sc = a.scale ?? 1;
    const base = (tt: number): Vec => {
      const fx = fol ? K(fol.x, tt, 540) : 0;
      const g = K(a.gap, tt, 300);
      return { x: fx - g + scrollAt(tt) - scroll, y: groundY + (a.yOff ?? 0) };
    };
    const alpha = a.alpha ? K(a.alpha, frame, 1) : 1;
    if (a.kind === 'wraith') {
      return (
        <svg key={a.id} width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <WraithRig path={(tt) => ({ ...base(tt), y: base(tt).y + Math.sin(tt * 0.09) * 8 })} t={frame} scale={sc} reach={K(a.reach, frame, 0.5)} facing={(a.facing ?? 1) as 1 | -1} alpha={alpha} />
        </svg>
      );
    }
    return (
      <svg key={a.id} width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} opacity={alpha}>
        <SerpentRig head={(tt) => ({ x: base(tt).x + Math.sin(tt * 0.07) * 70 * sc, y: base(tt).y + Math.sin(tt * 0.12) * 18 + Math.cos(tt * 0.07) * 40 * sc })} t={frame} width={(a.width ?? 40) * sc} segs={a.segs ?? 26} lag={0.6} open={K(a.open, frame, 0.3)} wave={30 * sc} />
      </svg>
    );
  };

  const back = (scene.vfx ?? []).filter((v) => v.layer === 'back');
  const front = (scene.vfx ?? []).filter((v) => v.layer !== 'back');
  const fadeIn = scene.fade?.inFrames ? prog(frame, 0, scene.fade.inFrames) : 1;
  const fadeOut = scene.fade?.outFrames ? 1 - prog(frame, dur - scene.fade.outFrames, scene.fade.outFrames) : 1;

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <GlitchWrap windows={scene.glitch ?? []}>
        <Camera keys={scene.camera?.keys} shakes={scene.camera?.shakes} handheld={scene.camera?.handheld ?? 0.5}>
          <Environment kind={scene.env.kind} scroll={scroll} groundY={groundY} seed={scene.env.seed ?? 1} />
          {back.map(renderVfx)}
          {actors.map(renderActor)}
          {front.map(renderVfx)}
        </Camera>
        {scene.grade && <ColorGrade {...scene.grade} />}
        <Vignette strength={scene.vignette ?? 0.75} />
        <Grain opacity={0.14} />
      </GlitchWrap>
      <AbsoluteFill style={{ background: scene.fade?.color ?? '#000', opacity: 1 - Math.min(fadeIn, fadeOut) }} />
    </AbsoluteFill>
  );
};
