import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { clamp, ease, fbm1, noise1, prog } from '../core/math';
import { W, H, palette } from '../theme';
import type { CharacterRecord, WheelSnapshotWheel } from '../registry/types';
import { HunterPointer, HunterWheel, ProtectorPointer, ProtectorWheel, WHEEL_R } from './WheelArt';
import { planSpin, pointerDeflection, spinAngle, spinSpeed, SpinPlan } from './kinematics';
import { DisplayText, Rule, SmallCaps } from '../ui/Text';
import { Fog, Particles, Vignette, Flash, GodRays } from '../vfx/atmosphere';
import { Shockwave } from '../vfx/magic';

export interface WheelStageProps {
  wheel: WheelSnapshotWheel;
  characters: Record<string, CharacterRecord>;
  spin: { start: number; dur: number; turns?: number; salt?: number };
  heading?: string;
  kicker?: string;
  /** show resolved result text after landing */
  reveal?: boolean;
}
export const wheelPlanFor = (wheel: WheelSnapshotWheel, spin: WheelStageProps['spin']): SpinPlan =>
  planSpin(wheel.entries, wheel.selectedIds[0], spin.start, spin.dur, spin.turns ?? 5, spin.salt ?? 1, 18);

const Chains: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
    {[70, 1010, 250, 830].map((x, k) => {
      const sway = Math.sin(frame * 0.03 + k * 1.7) * (10 + (k > 1 ? 4 : 10));
      const len = k > 1 ? 560 : 900;
      return (
        <g key={k} transform={`translate(${x} -40) rotate(${sway * 0.2})`} opacity={k > 1 ? 0.55 : 0.9}>
          {Array.from({ length: Math.floor(len / 34) }, (_, i) => (
            <ellipse key={i} cx={0} cy={i * 34} rx={i % 2 ? 6 : 12} ry={19} fill="none" stroke="#3a2a33" strokeWidth={6} />
          ))}
        </g>
      );
    })}
  </svg>
);

const Stars: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
    {Array.from({ length: 140 }, (_, i) => {
      const x = ((i * 7919) % 1000) / 1000 * W;
      const y = ((i * 6007) % 1000) / 1000 * H;
      const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(frame * (0.05 + (i % 7) * 0.012) + i));
      return <circle key={i} cx={x} cy={y} r={0.8 + (i % 5) * 0.45} fill="#dff1ff" opacity={tw * 0.8} />;
    })}
  </svg>
);

export const WheelStage: React.FC<WheelStageProps> = ({ wheel, characters, spin, heading, kicker, reveal = true }) => {
  const frame = useCurrentFrame();
  const hunter = wheel.role === 'hunter';
  const pal = hunter ? palette.hunter : palette.protector;
  const plan = wheelPlanFor(wheel, spin);
  const land = plan.start + plan.dur;
  const angle = frame < plan.start ? plan.from + frame * 0.35 + Math.sin(frame * 0.07) * 1.2 : spinAngle(frame, plan);
  const speed = frame < plan.start ? 0 : spinSpeed(frame, plan);
  const defl = frame < plan.start ? 0 : pointerDeflection(angle, wheel.entries);
  const intro = prog(frame, 0, 40, ease.outBack);
  const winGlow = prog(frame, land, 22, ease.outCubic);
  const punch = frame >= land ? Math.exp(-(frame - land) * 0.16) * 0.06 : 0;
  const push = 1 + prog(frame, plan.start, plan.dur, ease.inOutQuad) * 0.05 + punch;
  const sway = fbm1(frame * 0.02, 4);
  const sel = wheel.selectedIds[0];
  const ch = characters[sel];
  const entry = wheel.entries.find((e) => e.characterId === sel);
  const revealP = prog(frame, land + 16, 26, ease.outCubic);
  const rimShake = frame > plan.start && frame < land ? 1.5 * Math.min(1, Math.abs(speed) / 10) : 0;

  return (
    <AbsoluteFill style={{ background: hunter ? 'radial-gradient(ellipse 90% 60% at 50% 48%, #3a0a16 0%, #14040a 55%, #040105 100%)' : 'radial-gradient(ellipse 90% 60% at 50% 48%, #1b2f8a 0%, #0a1250 50%, #03051c 100%)' }}>
      {!hunter && <Stars frame={frame} />}
      {!hunter && (
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 20% 15%, rgba(143,233,255,0.18), transparent 40%), radial-gradient(circle at 85% 70%, rgba(244,200,114,0.16), transparent 45%)' }} />
      )}
      {hunter && <Chains frame={frame} />}
      {!hunter && <GodRays x={540} y={-120} color="255,236,180" opacity={0.2} spread={42} count={7} seed={4} />}
      <Fog color={hunter ? '170,30,50' : '120,170,255'} density={hunter ? 0.22 : 0.16} seed={hunter ? 2 : 6} y0={1000} y1={1800} />
      <Particles kind={hunter ? 'ember' : 'dust'} count={hunter ? 70 : 60} color={hunter ? '255,110,70' : '255,230,160'} seed={hunter ? 3 : 8} speed={hunter ? 1.6 : 0.7} opacity={0.9} />

      <Vignette strength={0.75} color={hunter ? '10,0,4' : '0,0,18'} />
      {/* title */}
      <div style={{ position: 'absolute', top: 120, left: 0, right: 0, opacity: prog(frame, 8, 24), transform: `translateY(${(1 - prog(frame, 8, 24, ease.outCubic)) * -30}px)` }}>
        <SmallCaps text={kicker ?? (hunter ? 'Vòng quay I' : 'Vòng quay II')} size={30} color={pal.glow} />
        <div style={{ height: 14 }} />
        <DisplayText text={heading ?? (hunter ? 'KẺ SĂN ĐUỔI' : 'NGƯỜI BẢO HỘ')} size={112} color={hunter ? '#ffe9de' : '#fff6d8'} glow={pal.main} progress={prog(frame, 6, 30)} />
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
          <Rule color={hunter ? '#e9d9bd' : '#f4c872'} progress={prog(frame, 18, 26, ease.outCubic)} />
        </div>
      </div>

      {/* wheel */}
      <AbsoluteFill style={{ transform: `perspective(2400px) rotateX(${6 + sway * 3}deg) rotateY(${noise1(frame * 0.02, 9) * 4}deg)`, transformOrigin: '540px 960px' }}>
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <g transform={`translate(${540 + rimShake * Math.sin(frame * 9)} ${930}) scale(${0.9 * push * (0.35 + 0.65 * intro)}) rotate(${(1 - intro) * -40})`} opacity={clamp(intro * 1.5)}>
            {hunter ? (
              <HunterWheel entries={wheel.entries} angle={angle} frame={frame} selectedId={sel} winGlow={winGlow} speed={speed} />
            ) : (
              <ProtectorWheel entries={wheel.entries} angle={angle} frame={frame} selectedId={sel} winGlow={winGlow} speed={speed} />
            )}
            {hunter ? <HunterPointer deflect={defl} frame={frame} /> : <ProtectorPointer deflect={defl} frame={frame} />}
          </g>
        </svg>
      </AbsoluteFill>
      <Shockwave at={land} x={540} y={960} maxR={760} color={hunter ? '255,90,80' : '255,236,170'} rings={3} dur={34} />
      <Flash at={land} dur={9} color={hunter ? '255,120,100' : '255,245,200'} peak={0.55} />

      {/* result */}
      {reveal && ch && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1440, opacity: revealP, transform: `translateY(${(1 - revealP) * 40}px)` }}>
          <SmallCaps text={hunter ? 'Kẻ săn đuổi đã được chọn' : 'Người bảo hộ đã được chọn'} size={26} color={pal.glow} />
          <div style={{ height: 6 }} />
          <DisplayText text={ch.nameVi.length > 22 ? ch.name : ch.nameVi} size={ch.nameVi.length > 14 ? 74 : 92} color="#fff" glow={pal.main} progress={revealP} />
          <div style={{ height: 8 }} />
          <SmallCaps text={entry?.visibility === 'portrait' ? `Chân dung chuẩn · v${entry.visualVersion}` : 'Hồ sơ concept · chân dung chờ phê duyệt'} size={22} color="#ffffffaa" spacing={0.2} />
        </div>
      )}
    </AbsoluteFill>
  );
};
