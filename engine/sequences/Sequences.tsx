// Series-wide bookends: opening, character reveal, cliffhanger, ending. Visual grammar stays identical across episodes.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { clamp, ease, noise1, prog } from '../core/math';
import { W, H, palette, fonts } from '../theme';
import type { CharacterRecord, Role, WheelEntry } from '../registry/types';
import { DisplayText, Rule, SmallCaps } from '../ui/Text';
import { Fog, Flash, Grain, Particles, Vignette, GodRays, GlitchWrap } from '../vfx/atmosphere';
import { Lightning, RuneCircle, Shockwave } from '../vfx/magic';
import { Defs, Silhouette, WHEEL_R } from '../wheels/WheelArt';
import { resolveAsset } from '../assets';

const Backdrop: React.FC<{ role?: Role | 'series' }> = ({ role = 'series' }) => {
  const bg = role === 'hunter' ? 'radial-gradient(ellipse 80% 55% at 50% 50%, #3a0a16, #12030a 60%, #030104)' : role === 'protector' ? 'radial-gradient(ellipse 80% 55% at 50% 50%, #1c3290, #090f4a 60%, #02041a)' : 'radial-gradient(ellipse 80% 55% at 50% 45%, #1c1236, #0a0618 60%, #020106)';
  return <AbsoluteFill style={{ background: bg }} />;
};

// ----------------------------------------------------------------- OPENING
export const SeriesOpening: React.FC<{ title?: [string, string]; tagline?: string }> = ({ title = ['FATE', 'ROULETTE'], tagline = 'Số phận quay. Bạn chạy.' }) => {
  const frame = useCurrentFrame();
  const hit = 60;
  const draw = prog(frame, 6, 54, ease.inOutCubic);
  const push = 1 + prog(frame, 0, 180, ease.outQuad) * 0.14 + (frame > hit ? Math.exp(-(frame - hit) * 0.2) * 0.05 : 0);
  const spin = frame * 0.8 + 40 * ease.outCubic(clamp(frame / 80));
  return (
    <AbsoluteFill style={{ background: '#020106' }}>
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <Backdrop />
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 46%, rgba(255,70,90,0.16), transparent 55%)', opacity: prog(frame, 40, 40) }} />
        <GodRays x={540} y={-200} color="255,150,170" opacity={0.12} spread={34} count={7} seed={9} />
        <Fog color="140,60,110" density={0.2} seed={11} y0={900} y1={1700} />
        <RuneCircle cx={540} cy={900} r={440} color="255,92,112" accent="255,235,210" progress={draw} spin={0.18} seed={4} runes={32} />
        <RuneCircle cx={540} cy={900} r={300} color="244,200,114" accent="255,255,255" progress={prog(frame, 20, 54, ease.inOutCubic)} spin={-0.3} seed={9} runes={20} />
        <Particles kind="ember" count={80} color="255,110,90" seed={2} speed={1.4} />
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
          <g transform={`translate(540 900) rotate(${spin}) scale(${0.35 + 0.65 * prog(frame, 20, 50, ease.outBack)})`} opacity={prog(frame, 24, 20)}>
            <circle r={120} fill="#0b0510" stroke="#f4c872" strokeWidth={5} />
            {Array.from({ length: 8 }, (_, k) => (
              <path key={k} d={`M0,0 L${Math.sin((k / 8) * Math.PI * 2) * 112},${-Math.cos((k / 8) * Math.PI * 2) * 112}`} stroke={k % 2 ? '#e0304a' : '#f4c872'} strokeWidth={k % 2 ? 6 : 10} />
            ))}
            <circle r={36} fill="#e0304a" stroke="#fff3d6" strokeWidth={4} />
          </g>
          <path d="M540,742 l-22,-40 h44z" fill="#fff3d6" opacity={prog(frame, 30, 16)} />
        </svg>
      </AbsoluteFill>
      <Lightning at={hit} dur={10} from={{ x: 300, y: -20 }} to={{ x: 520, y: 930 }} color="255,140,150" seed={5} flash={0.5} />
      <Shockwave at={hit} x={540} y={900} maxR={900} color="255,210,200" rings={3} dur={36} />
      <Flash at={hit} dur={8} color="255,220,220" peak={0.7} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1280 }}>
        <DisplayText text={title[0]} size={170} color="#fff1e6" glow="#e0304a" progress={prog(frame, hit, 22)} spacing={0.16} />
        <DisplayText text={title[1]} size={118} color="#f4c872" glow="#f4c872" progress={prog(frame, hit + 8, 30)} spacing={0.22} style={{ marginTop: -6 }} />
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
          <Rule color="#f4c872" progress={prog(frame, hit + 20, 30, ease.outCubic)} />
        </div>
        <div style={{ marginTop: 14, opacity: prog(frame, hit + 40, 30) }}>
          <SmallCaps text={tagline} size={32} color="#ffffffcc" spacing={0.28} />
        </div>
      </div>
      <Vignette strength={0.8} />
      <Grain />
      <AbsoluteFill style={{ background: '#000', opacity: 1 - prog(frame, 0, 24) }} />
    </AbsoluteFill>
  );
};

// ----------------------------------------------------------------- CHARACTER REVEAL
export const CharacterReveal: React.FC<{ role: Role; character: CharacterRecord; entry: WheelEntry; kicker?: string }> = ({ role, character, entry, kicker }) => {
  const frame = useCurrentFrame();
  const hunter = role === 'hunter';
  const pal = hunter ? palette.hunter : palette.protector;
  const rise = prog(frame, 14, 50, ease.outCubic);
  const boom = 56;
  const float = Math.sin(frame * 0.06) * 10;
  const R = 270;
  const col = hunter ? '255,80,96' : '255,224,150';
  const portrait = entry.visibility === 'portrait' && entry.portraitPath;
  return (
    <AbsoluteFill>
      <Backdrop role={role} />
      <GodRays x={540} y={-150} color={hunter ? '255,90,90' : '255,236,180'} opacity={0.16} spread={44} count={9} seed={hunter ? 2 : 3} />
      <Fog color={hunter ? '160,30,50' : '110,160,255'} density={0.2} seed={hunter ? 21 : 22} y0={1000} y1={1700} />
      <RuneCircle cx={540} cy={1010} r={470} tilt={0.3} color={col} accent="255,255,255" progress={prog(frame, 0, 50, ease.inOutCubic)} spin={hunter ? -0.3 : 0.3} seed={hunter ? 5 : 6} runes={34} />
      <RuneCircle cx={540} cy={1010} r={320} tilt={0.3} color={col} accent="255,255,255" progress={prog(frame, 10, 50, ease.inOutCubic)} spin={hunter ? 0.4 : -0.4} seed={11} runes={22} glow={0.7} />
      <Particles kind={hunter ? 'ember' : 'dust'} count={70} color={hunter ? '255,110,80' : '255,236,170'} seed={hunter ? 7 : 8} speed={1.2} />
      {/* medallion */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <Defs />
        <g transform={`translate(540 ${700 + float + (1 - rise) * 160}) scale(${0.6 + 0.4 * rise})`} opacity={rise}>
          <circle r={R + 120} fill={`rgba(${col},0.12)`} />
          <circle r={R + 50} fill={`rgba(${col},0.12)`} />
          <clipPath id="rv-clip">
            <circle r={R} />
          </clipPath>
          <g clipPath="url(#rv-clip)">
            {portrait ? (
              <image href={resolveAsset(entry.portraitPath!)} x={-R} y={-R} width={R * 2} height={R * 2} preserveAspectRatio="xMidYMid slice" />
            ) : (
              <Silhouette id={character.id} role={role} r={R} glow={hunter ? '#ff4a4a' : '#8fe9ff'} />
            )}
          </g>
          <circle r={R + 8} fill="none" stroke={hunter ? '#e9dcc4' : '#f4c872'} strokeWidth={12} />
          <circle r={R + 22} fill="none" stroke={hunter ? '#e0304a' : '#8fe9ff'} strokeWidth={3} opacity={0.7} />
          {Array.from({ length: hunter ? 16 : 24 }, (_, k) => {
            const n = hunter ? 16 : 24;
            const a = (k / n) * 360;
            const p = { x: Math.sin((a * Math.PI) / 180) * (R + 24), y: -Math.cos((a * Math.PI) / 180) * (R + 24) };
            return hunter ? (
              <path key={k} d={`M${p.x - 9},${p.y} L${p.x},${p.y - 38 - (k % 2) * 16} L${p.x + 9},${p.y}Z`} fill="#e9dcc4" stroke="#12060a" strokeWidth={2} transform={`rotate(${a} ${p.x} ${p.y})`} />
            ) : (
              <ellipse key={k} cx={p.x} cy={p.y} rx={7} ry={20} fill="#f4c872" transform={`rotate(${a + 28} ${p.x} ${p.y})`} />
            );
          })}
        </g>
      </svg>
      {hunter ? (
        <Lightning at={boom} dur={12} from={{ x: 880, y: -30 }} to={{ x: 560, y: 720 }} color="255,100,110" seed={14} flash={0.4} />
      ) : (
        <Shockwave at={boom} x={540} y={700} color="255,236,170" maxR={820} rings={3} />
      )}
      <Shockwave at={boom} x={540} y={1010} color={col} maxR={700} tilt={0.3} rings={2} />
      <Flash at={boom} dur={9} color={hunter ? '255,110,110' : '255,245,210'} peak={0.5} />
      {/* text */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1190 }}>
        <div style={{ opacity: prog(frame, boom, 16) }}>
          <SmallCaps text={kicker ?? (hunter ? 'Kẻ săn đuổi' : 'Người bảo hộ')} size={30} color={pal.glow} />
        </div>
        <div style={{ height: 8 }} />
        <DisplayText text={character.nameVi} size={character.nameVi.length > 12 ? 92 : 118} color="#fff" glow={pal.main} progress={prog(frame, boom + 4, 30)} />
        <div style={{ display: 'flex', justifyContent: 'center', margin: '16px 0 18px' }}>
          <Rule color={hunter ? '#e9dcc4' : '#f4c872'} progress={prog(frame, boom + 14, 24, ease.outCubic)} />
        </div>
        <div style={{ opacity: prog(frame, boom + 24, 20), display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap', padding: '0 60px' }}>
          {[...character.powers.slice(0, 2), character.origin].map((t, i) => (
            <div key={i} style={{ fontFamily: fonts.body, fontWeight: 700, fontSize: 28, color: '#fff', padding: '8px 22px', borderRadius: 40, border: `2px solid ${pal.main}`, background: `${pal.deep}aa` }}>{t}</div>
          ))}
        </div>
        <div style={{ marginTop: 22, opacity: prog(frame, boom + 36, 20) }}>
          <SmallCaps text={portrait ? `Chân dung chuẩn · v${entry.visualVersion}` : 'Concept · thiết kế chờ phê duyệt'} size={22} color="#ffffff99" spacing={0.2} />
        </div>
      </div>
      <Vignette strength={0.8} />
      <Grain />
      <AbsoluteFill style={{ background: '#000', opacity: 1 - prog(frame, 0, 10) }} />
    </AbsoluteFill>
  );
};

// ----------------------------------------------------------------- CLIFFHANGER
export const Cliffhanger: React.FC<{ children: React.ReactNode; dur: number; text?: string; teaser?: string }> = ({ children, dur, text = 'CÒN TIẾP…', teaser = 'PHẦN 2 · SỐ PHẬN KHÔNG CHỌN BẠN' }) => {
  const frame = useCurrentFrame();
  const zoom = 1 + prog(frame, 0, dur, ease.inQuad) * 0.18;
  const beat = (frame % 30) / 30;
  const heart = frame > 20 ? Math.pow(Math.max(0, 1 - beat * 3.2), 2) * 0.05 : 0;
  const sat = 1 - prog(frame, 10, 90) * 0.85;
  const cut = dur - 14;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <GlitchWrap windows={[[dur - 46, 5], [dur - 26, 4], [dur - 16, 3]]} amp={34}>
        <AbsoluteFill style={{ transform: `scale(${zoom + heart})`, filter: `saturate(${sat}) contrast(1.1)` }}>{children}</AbsoluteFill>
      </GlitchWrap>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, transparent ${60 - prog(frame, 0, dur) * 30}%, rgba(40,0,6,${0.4 + heart * 6}) 100%)` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 740, opacity: prog(frame, 40, 20) * (frame > cut ? 0 : 1), transform: `scale(${1 + (1 - prog(frame, 40, 30, ease.outCubic)) * 0.3})` }}>
        <DisplayText text={text} size={150} color="#fff0ea" glow="#e0304a" progress={prog(frame, 38, 28)} spacing={0.1} />
        <div style={{ marginTop: 20, opacity: prog(frame, 70, 24) }}>
          <SmallCaps text={teaser} size={28} color="#ffd9d9" spacing={0.26} />
        </div>
      </div>
      <Flash at={cut} dur={6} color="255,255,255" peak={0.85} />
      <AbsoluteFill style={{ background: '#000', opacity: frame > cut + 5 ? 1 : 0 }} />
    </AbsoluteFill>
  );
};

// ----------------------------------------------------------------- ENDING
export const SeriesEnding: React.FC<{ lines?: string[]; footer?: string; dur: number }> = ({ lines = ['Câu chuyện thật sự', 'chỉ vừa bắt đầu.'], footer = 'Theo dõi để xem phần tiếp theo', dur }) => {
  const frame = useCurrentFrame();
  const out = 1 - prog(frame, dur - 24, 24);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop />
      <GodRays x={540} y={-100} color="255,200,150" opacity={0.1} spread={30} count={5} seed={12} />
      <Fog color="120,70,130" density={0.2} seed={31} />
      <Particles kind="ember" count={50} color="255,160,110" seed={14} speed={0.9} />
      <RuneCircle cx={540} cy={780} r={360} color="244,200,114" accent="255,255,255" progress={prog(frame, 0, 40, ease.outCubic)} spin={0.25} seed={7} runes={26} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(540 780) rotate(${frame * 0.6}) scale(${0.9 + 0.04 * Math.sin(frame * 0.1)})`} opacity={prog(frame, 6, 20)}>
          <circle r={110} fill="#0b0510" stroke="#f4c872" strokeWidth={5} />
          {Array.from({ length: 8 }, (_, k) => (
            <path key={k} d={`M0,0 L${Math.sin((k / 8) * Math.PI * 2) * 102},${-Math.cos((k / 8) * Math.PI * 2) * 102}`} stroke={k % 2 ? '#e0304a' : '#f4c872'} strokeWidth={k % 2 ? 5 : 9} />
          ))}
          <circle r={32} fill="#e0304a" stroke="#fff3d6" strokeWidth={4} />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1130 }}>
        {lines.map((l, i) => (
          <DisplayText key={i} text={l} size={84} color="#fff3e2" glow="#f4c872" progress={prog(frame, 16 + i * 14, 26)} spacing={0.03} />
        ))}
        <div style={{ display: 'flex', justifyContent: 'center', margin: '26px 0' }}>
          <Rule color="#f4c872" progress={prog(frame, 50, 24, ease.outCubic)} />
        </div>
        <div style={{ opacity: prog(frame, 66, 20) }}>
          <SmallCaps text={footer} size={28} color="#ffffffcc" spacing={0.2} />
        </div>
        <div style={{ opacity: prog(frame, 86, 20) * (0.7 + 0.3 * noise1(frame * 0.2, 1)), marginTop: 56 }}>
          <DisplayText text="FATE ROULETTE" size={46} color="#f4c872" glow="#f4c872" spacing={0.3} stagger={false} weight={700} />
        </div>
      </div>
      <Vignette strength={0.8} />
      <Grain />
    </AbsoluteFill>
  );
};
export const _w = WHEEL_R;
