// The two signature wheels. Both consume WheelEntry[] straight from a frozen snapshot:
//  - portrait entries render their canonical portrait (resolved through resolveAsset)
//  - silhouette entries render a mystery bust (never an invented portrait)
import React from 'react';
import { DEG, TAU, Vec, hash, rng } from '../core/math';
import { runePath } from '../vfx/magic';
import type { WheelEntry } from '../registry/types';
import { layoutSegments, Seg } from './kinematics';
import { resolveAsset } from '../assets';

const pol = (a: number, r: number): Vec => ({ x: Math.sin(a * DEG) * r, y: -Math.cos(a * DEG) * r });
const P = (v: Vec) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`;
export const wedge = (r0: number, r1: number, a0: number, a1: number) => {
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${P(pol(a0, r1))} A${r1} ${r1} 0 ${large} 1 ${P(pol(a1, r1))} L${P(pol(a1, r0))} A${r0} ${r0} 0 ${large} 0 ${P(pol(a0, r0))}Z`;
};

export const WHEEL_R = 470;

// ------------------------------------------------------------------ medallion
const BUSTS = [
  // hooded
  'M-46,78 C-54,2 -40,-62 0,-72 C40,-62 54,2 46,78Z M-104,108 C-96,64 -52,54 0,54 C52,54 96,64 104,108Z',
  // horned
  'M-34,70 C-42,10 -36,-40 0,-48 C36,-40 42,10 34,70Z M-30,-34 C-62,-62 -60,-96 -44,-110 C-46,-80 -28,-62 -16,-48Z M30,-34 C62,-62 60,-96 44,-110 C46,-80 28,-62 16,-48Z M-100,108 C-92,66 -50,56 0,56 C50,56 92,66 100,108Z',
  // long hair
  'M-40,-8 C-44,-60 -20,-72 0,-72 C20,-72 44,-60 40,-8 C54,40 70,80 80,110 L-80,110 C-70,80 -54,40 -40,-8Z',
];
export const Silhouette: React.FC<{ id: string; role: 'hunter' | 'protector'; r: number; glow: string }> = ({ id, role, r, glow }) => {
  const h = hash(id.length * 31 + id.charCodeAt(0) * 7 + id.charCodeAt(id.length - 1));
  const bust = BUSTS[Math.floor(h * 3)];
  const s = r / 100;
  return (
    <g>
      <rect x={-r} y={-r} width={r * 2} height={r * 2} fill={`url(#${role === 'hunter' ? 'hw' : 'pw'}-mist)`} />
      <g transform={`scale(${s}) translate(0 6)`}>
        <path d={bust} fill="#05030a" stroke={glow} strokeOpacity={0.5} strokeWidth={3} fillRule="nonzero" />
        <circle cx={-14} cy={-14} r={4.5} fill={glow} />
        <circle cx={14} cy={-14} r={4.5} fill={glow} />
        <circle cx={-14} cy={-14} r={14} fill={glow} opacity={0.22} />
        <circle cx={14} cy={-14} r={14} fill={glow} opacity={0.22} />
      </g>
      <rect x={-r} y={-r} width={r * 2} height={r * 2} fill="url(#wm-shade)" />
    </g>
  );
};

const Medallion: React.FC<{ seg: Seg; role: 'hunter' | 'protector'; r: number; rm: number; wheelAngle: number; glow: string; selectedDim: boolean }> = ({ seg, role, r, rm, wheelAngle, glow, selectedDim }) => {
  const c = pol(seg.mid, rm);
  const e = seg.entry;
  const gold = role === 'protector';
  const id = `mc-${role}-${seg.i}`;
  const hunter = role === 'hunter';
  return (
    <g transform={`translate(${P(c)}) rotate(${seg.mid})`} opacity={selectedDim ? 0.55 : 1}>
      <circle r={r + 18} fill={glow} opacity={0.18} />
      <clipPath id={id}>
        <circle r={r} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        {e.visibility === 'portrait' && e.portraitPath ? (
          <>
            <rect x={-r} y={-r} width={r * 2} height={r * 2} fill="#000" />
            <image href={resolveAsset(e.portraitPath)} x={-r} y={-r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMid slice" />
          </>
        ) : (
          <Silhouette id={e.characterId} role={role} r={r} glow={glow} />
        )}
      </g>
      {/* frame */}
      {hunter ? (
        <g>
          <circle r={r + 5} fill="none" stroke="#1a0b12" strokeWidth={12} />
          <circle r={r + 5} fill="none" stroke="url(#hw-bone)" strokeWidth={5} />
          {Array.from({ length: 14 }, (_, k) => {
            const a = (k / 14) * 360 + 6;
            const p0 = pol(a, r + 8);
            const p1 = pol(a + 4, r + 8);
            const t = pol(a + 1.6, r + 28 + (k % 2) * 8);
            return <path key={k} d={`M${P(p0)} L${P(t)} L${P(p1)}Z`} fill="url(#hw-bone)" stroke="#1a0b12" strokeWidth={1.5} />;
          })}
          {e.visibility === 'portrait' && <circle r={r + 3} fill="none" stroke="#ff5a4a" strokeWidth={2.5} opacity={0.9} />}
        </g>
      ) : (
        <g>
          <circle r={r + 6} fill="none" stroke="#2a1d08" strokeWidth={10} />
          <circle r={r + 6} fill="none" stroke="url(#pw-gold)" strokeWidth={5.5} />
          <circle r={r - 2} fill="none" stroke="#fff6d8" strokeWidth={1.2} opacity={0.6} />
          {Array.from({ length: 18 }, (_, k) => {
            const a = (k / 18) * 360;
            const p = pol(a, r + 17);
            return <ellipse key={k} cx={p.x} cy={p.y} rx={4.5} ry={11} fill="url(#pw-gold)" transform={`rotate(${a + (k % 2 ? 28 : -28)} ${p.x} ${p.y})`} opacity={0.95} />;
          })}
          <path d={`M-10,${-r - 22} L0,${-r - 38} L10,${-r - 22} L0,${-r - 12}Z`} fill="#7fe9ff" stroke="#fff6d8" strokeWidth={1.5} />
        </g>
      )}
      <g transform={`rotate(${-seg.mid - wheelAngle})`} />
    </g>
  );
};

export const Defs: React.FC = () => (
  <defs>
    {/* hunter */}
    <linearGradient id="hw-iron" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stopColor="#4a3a44" />
      <stop offset="0.5" stopColor="#1b1219" />
      <stop offset="1" stopColor="#3a2a33" />
    </linearGradient>
    <linearGradient id="hw-bone" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stopColor="#fff3dc" />
      <stop offset="1" stopColor="#a8987c" />
    </linearGradient>
    <radialGradient id="hw-seg" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.35" stopColor="#1a0408" />
      <stop offset="0.75" stopColor="#5e0b1c" />
      <stop offset="1" stopColor="#8e1428" />
    </radialGradient>
    <radialGradient id="hw-seg2" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.35" stopColor="#0a0206" />
      <stop offset="0.8" stopColor="#2c0712" />
      <stop offset="1" stopColor="#4a0d1c" />
    </radialGradient>
    <radialGradient id="hw-mist" cx="0.5" cy="0.35" r="0.8">
      <stop offset="0" stopColor="#7a1226" />
      <stop offset="1" stopColor="#10030a" />
    </radialGradient>
    <radialGradient id="hw-hub">
      <stop offset="0" stopColor="#ff3a3a" />
      <stop offset="0.5" stopColor="#7a0c1c" />
      <stop offset="1" stopColor="#12030a" />
    </radialGradient>
    {/* protector */}
    <linearGradient id="pw-gold" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stopColor="#fff2c0" />
      <stop offset="0.45" stopColor="#f0b84a" />
      <stop offset="1" stopColor="#8a5a1a" />
    </linearGradient>
    <radialGradient id="pw-seg" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.3" stopColor="#0a1450" />
      <stop offset="0.8" stopColor="#1e3a9a" />
      <stop offset="1" stopColor="#3a68d0" />
    </radialGradient>
    <radialGradient id="pw-seg2" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.3" stopColor="#070d3a" />
      <stop offset="0.8" stopColor="#14287a" />
      <stop offset="1" stopColor="#264aa8" />
    </radialGradient>
    <radialGradient id="pw-mist" cx="0.5" cy="0.35" r="0.8">
      <stop offset="0" stopColor="#4a8ae0" />
      <stop offset="1" stopColor="#060c30" />
    </radialGradient>
    <radialGradient id="wm-shade" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.55" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#000" stopOpacity="0.7" />
    </radialGradient>
  </defs>
);

export interface WheelProps {
  entries: WheelEntry[];
  angle: number; // degrees clockwise
  frame: number;
  selectedId?: string | null;
  /** 0..1 glow intensity of the winning segment (after landing) */
  winGlow?: number;
  speed?: number; // deg per frame, for blur/dilation cues
}

// ------------------------------------------------------------------ HUNTER WHEEL
export const HunterWheel: React.FC<WheelProps> = ({ entries, angle, frame, selectedId, winGlow = 0, speed = 0 }) => {
  const segs = layoutSegments(entries);
  const pulse = 0.6 + 0.4 * Math.sin(frame * 0.12);
  const medR = Math.min(128, (Math.PI * 300) / Math.max(3, entries.length) * 0.78);
  const dilate = Math.min(1, Math.abs(speed) / 14);
  return (
    <g>
      <Defs />
      {/* hellglow */}
      <circle r={WHEEL_R + 120} fill="url(#hw-hub)" opacity={0.18 + 0.1 * pulse} />
      <g transform={`rotate(${angle})`}>
        {/* spiked outer rim */}
        {Array.from({ length: 48 }, (_, k) => {
          const a = (k / 48) * 360;
          const big = k % 12 === 0;
          return <path key={k} d={`M${P(pol(a - 3.2, WHEEL_R - 6))} L${P(pol(a, WHEEL_R + (big ? 40 : 22)))} L${P(pol(a + 3.2, WHEEL_R - 6))}Z`} fill="url(#hw-iron)" stroke="#080208" strokeWidth={2} />;
        })}
        <circle r={WHEEL_R} fill="url(#hw-iron)" />
        <circle r={WHEEL_R} fill="none" stroke="#ff3a4a" strokeWidth={2} opacity={0.5 + 0.3 * pulse} />
        <circle r={WHEEL_R - 66} fill="#0a0408" />
        {/* runes on iron band */}
        {Array.from({ length: 54 }, (_, k) => {
          const a = (k / 54) * 360;
          const p = pol(a, WHEEL_R - 33);
          return (
            <g key={k} transform={`translate(${P(p)}) rotate(${a})`}>
              <path d={runePath(k + 3, 11)} stroke="#ff4258" strokeWidth={3.8} opacity={0.2 + 0.2 * pulse} fill="none" strokeLinecap="round" />
              <path d={runePath(k + 3, 11)} stroke="#ff8a7a" strokeWidth={1.8} opacity={0.5 + 0.4 * (0.5 + 0.5 * Math.sin(frame * 0.1 + k))} fill="none" strokeLinecap="round" />
            </g>
          );
        })}
        {/* segments */}
        {segs.map((s) => {
          const win = selectedId === s.entry.characterId;
          return (
            <g key={s.i}>
              <path d={wedge(172, WHEEL_R - 66, s.a0 + 0.9, s.a1 - 0.9)} fill={`url(#${s.i % 2 ? 'hw-seg2' : 'hw-seg'})`} />
              {win && <path d={wedge(172, WHEEL_R - 66, s.a0 + 0.9, s.a1 - 0.9)} fill="#ff5a3a" opacity={winGlow * (0.25 + 0.2 * pulse)} />}
              <path d={wedge(180, 200, s.a0 + 2, s.a1 - 2)} fill="none" stroke="#e9d9bd" strokeOpacity={0.35} strokeWidth={2} />
              <path d={wedge(360, 372, s.a0 + 4, s.a1 - 4)} fill="none" stroke="#e9d9bd" strokeOpacity={0.3} strokeWidth={1.5} strokeDasharray="6 8" />
            </g>
          );
        })}
        {/* vein cracks */}
        {segs.map((s, i) => {
          const r = rng(i * 77 + 5);
          let d = `M${P(pol(s.mid + (r() - 0.5) * 8, 190))}`;
          for (let k = 1; k <= 5; k++) d += ` L${P(pol(s.mid + (r() - 0.5) * s.span * 0.6, 190 + k * 34))}`;
          return <path key={i} d={d} stroke="#ff2f42" strokeWidth={1.6} opacity={0.18 + 0.14 * pulse} fill="none" />;
        })}
        {/* bone spikes at boundaries (pegs) */}
        {segs.map((s) => (
          <g key={s.i}>
            <path d={`M${P(pol(s.a0 - 1.8, WHEEL_R - 66))} L${P(pol(s.a0, WHEEL_R + 62))} L${P(pol(s.a0 + 1.8, WHEEL_R - 66))}Z`} fill="url(#hw-bone)" stroke="#12060a" strokeWidth={2.5} />
            <path d={`M${P(pol(s.a0, 190))} L${P(pol(s.a0, WHEEL_R - 66))}`} stroke="url(#hw-bone)" strokeWidth={5} />
            <circle cx={pol(s.a0, WHEEL_R - 66).x} cy={pol(s.a0, WHEEL_R - 66).y} r={11} fill="#ff2f42" stroke="#12060a" strokeWidth={3} />
            <circle cx={pol(s.a0, WHEEL_R - 66).x} cy={pol(s.a0, WHEEL_R - 66).y} r={4} fill="#ffd0c0" />
          </g>
        ))}
        {/* medallions */}
        {segs.map((s) => (
          <Medallion key={s.i} seg={s} role="hunter" r={medR} rm={290} wheelAngle={angle} glow="#ff4a4a" selectedDim={!!selectedId && winGlow > 0.5 && selectedId !== s.entry.characterId} />
        ))}
        {/* vertebrae ring */}
        <circle r={172} fill="#0a0408" stroke="url(#hw-bone)" strokeWidth={5} />
        {Array.from({ length: 28 }, (_, k) => {
          const p = pol((k / 28) * 360, 160);
          return <circle key={k} cx={p.x} cy={p.y} r={9} fill="url(#hw-bone)" stroke="#12060a" strokeWidth={2.5} />;
        })}
      </g>
      {/* hub: eye of the maw (stays upright) */}
      <g>
        <circle r={140} fill="#0a0408" />
        <g transform={`rotate(${-angle * 0.35})`} opacity={0.8}>
          {Array.from({ length: 10 }, (_, k) => (
            <path key={k} d={`M0,0 Q${40 + (k % 3) * 10},${-60} ${pol((k / 10) * 360, 134).x},${pol((k / 10) * 360, 134).y}`} stroke="#ff3a4a" strokeWidth={2.4} fill="none" opacity={0.5} transform={`rotate(${(k / 10) * 360})`} />
          ))}
        </g>
        <path d="M-120,0 Q0,-92 120,0 Q0,92 -120,0Z" fill="#12030a" stroke="url(#hw-bone)" strokeWidth={6} />
        <ellipse rx={78} ry={78} fill="url(#hw-hub)" clipPath="" />
        <clipPath id="eye-clip">
          <path d="M-118,0 Q0,-90 118,0 Q0,90 -118,0Z" />
        </clipPath>
        <g clipPath="url(#eye-clip)">
          <circle r={96} fill="#e9d6c4" />
          <circle r={96} fill="url(#hw-hub)" opacity={0.35} />
          <circle r={58} fill="#c01428" />
          <circle r={58} fill="none" stroke="#3a0610" strokeWidth={5} />
          <ellipse rx={8 + dilate * 4 + winGlow * 10} ry={54} fill="#050102" />
          <circle cx={-18} cy={-22} r={9} fill="#fff" opacity={0.85} />
          {/* lids */}
          <path d={`M-130,${-8 - 70 * (1 - Math.min(1, 0.5 + dilate * 0.6 + winGlow * 0.5))} Q0,${-100 + 40 * (1 - dilate)} 130,-8 L130,-130 L-130,-130Z`} fill="#12030a" opacity={0} />
        </g>
        <circle r={140} fill="none" stroke="#ff3a4a" strokeWidth={3} opacity={0.5 + 0.3 * pulse} />
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ PROTECTOR WHEEL
export const ProtectorWheel: React.FC<WheelProps> = ({ entries, angle, frame, selectedId, winGlow = 0, speed = 0 }) => {
  const segs = layoutSegments(entries);
  const pulse = 0.6 + 0.4 * Math.sin(frame * 0.1);
  const medR = Math.min(128, (Math.PI * 300) / Math.max(3, entries.length) * 0.76);
  return (
    <g>
      <Defs />
      {/* radiant halo */}
      <g opacity={0.5}>
        {Array.from({ length: 36 }, (_, k) => {
          const a = (k / 36) * 360 + frame * 0.2;
          return <path key={k} d={`M0,0 L${P(pol(a - 1.6, 780))} L${P(pol(a + 1.6, 780))}Z`} fill="#bfe8ff" opacity={k % 2 ? 0.05 : 0.1} />;
        })}
      </g>
      <circle r={WHEEL_R + 80} fill="none" stroke="#bfefff" strokeWidth={2} opacity={0.35} />
      {/* counter-rotating outer ring (static w.r.t. spin for parallax depth) */}
      <g transform={`rotate(${-angle * 0.18})`}>
        {Array.from({ length: 12 }, (_, k) => {
          const p = pol((k / 12) * 360, WHEEL_R + 66);
          return <path key={k} d={`M${p.x - 12},${p.y} L${p.x},${p.y - 22} L${p.x + 12},${p.y} L${p.x},${p.y + 22}Z`} fill="url(#pw-gold)" opacity={0.9} transform={`rotate(${(k / 12) * 360} ${p.x} ${p.y})`} />;
        })}
        <circle r={WHEEL_R + 46} fill="none" stroke="url(#pw-gold)" strokeWidth={3} strokeDasharray="2 14" />
      </g>
      <g transform={`rotate(${angle})`}>
        <circle r={WHEEL_R + 6} fill="#241606" />
        <circle r={WHEEL_R} fill="url(#pw-gold)" />
        <circle r={WHEEL_R - 46} fill="#0b1240" />
        {/* tick scale */}
        {Array.from({ length: 120 }, (_, k) => {
          const a = (k / 120) * 360;
          const L = k % 10 === 0 ? 26 : k % 5 === 0 ? 18 : 10;
          return <path key={k} d={`M${P(pol(a, WHEEL_R - 4))} L${P(pol(a, WHEEL_R - 4 - L))}`} stroke="#3a2406" strokeWidth={k % 10 === 0 ? 3 : 1.6} />;
        })}
        <circle r={WHEEL_R - 46} fill="none" stroke="#3a2406" strokeWidth={3} />
        {/* segments */}
        {segs.map((s) => {
          const win = selectedId === s.entry.characterId;
          const r = rng(s.i * 41 + 9);
          return (
            <g key={s.i}>
              <path d={wedge(172, WHEEL_R - 46, s.a0 + 0.8, s.a1 - 0.8)} fill={`url(#${s.i % 2 ? 'pw-seg2' : 'pw-seg'})`} />
              {win && <path d={wedge(172, WHEEL_R - 46, s.a0 + 0.8, s.a1 - 0.8)} fill="#fff1b0" opacity={winGlow * (0.22 + 0.15 * pulse)} />}
              {/* starfield + constellation */}
              {Array.from({ length: 26 }, (_, k) => {
                const p = pol(s.a0 + 3 + r() * (s.span - 6), 200 + r() * 180);
                return <circle key={k} cx={p.x} cy={p.y} r={0.8 + r() * 1.8} fill="#e8f4ff" opacity={0.4 + 0.5 * (0.5 + 0.5 * Math.sin(frame * 0.12 + k + s.i))} />;
              })}
              {(() => {
                const q = rng(s.i * 5 + 2);
                const pts = Array.from({ length: 5 }, () => pol(s.a0 + 6 + q() * (s.span - 12), 205 + q() * 160));
                return <path d={'M' + pts.map(P).join(' L')} stroke="#bfe8ff" strokeWidth={1.2} fill="none" opacity={0.3} />;
              })()}
              <path d={wedge(176, 184, s.a0 + 1.6, s.a1 - 1.6)} fill="none" stroke="#f6d98a" strokeWidth={2} opacity={0.8} />
              <path d={wedge(352, 360, s.a0 + 3, s.a1 - 3)} fill="none" stroke="#f6d98a" strokeWidth={1.5} opacity={0.6} strokeDasharray="3 7" />
            </g>
          );
        })}
        {/* gold dividers with gems */}
        {segs.map((s) => (
          <g key={s.i}>
            <path d={`M${P(pol(s.a0, 172))} L${P(pol(s.a0, WHEEL_R - 46))}`} stroke="url(#pw-gold)" strokeWidth={7} />
            <path d={`M${P(pol(s.a0 - 2, WHEEL_R - 46))} L${P(pol(s.a0, WHEEL_R + 34))} L${P(pol(s.a0 + 2, WHEEL_R - 46))}Z`} fill="url(#pw-gold)" stroke="#3a2406" strokeWidth={2} />
            <circle cx={pol(s.a0, WHEEL_R - 28).x} cy={pol(s.a0, WHEEL_R - 28).y} r={11} fill="#7fe9ff" stroke="#fff6d8" strokeWidth={3} />
            <circle cx={pol(s.a0, WHEEL_R - 28).x - 3} cy={pol(s.a0, WHEEL_R - 28).y - 3} r={3} fill="#fff" />
          </g>
        ))}
        {segs.map((s) => (
          <Medallion key={s.i} seg={s} role="protector" r={medR} rm={290} wheelAngle={angle} glow="#8fe9ff" selectedDim={!!selectedId && winGlow > 0.5 && selectedId !== s.entry.characterId} />
        ))}
      </g>
      {/* inner astrolabe ring */}
      <g transform={`rotate(${-angle * 0.5})`}>
        <circle r={172} fill="#0b1240" stroke="url(#pw-gold)" strokeWidth={8} />
        <circle r={150} fill="none" stroke="url(#pw-gold)" strokeWidth={2} strokeDasharray="1 9" />
        {Array.from({ length: 24 }, (_, k) => {
          const a = (k / 24) * 360;
          const p = pol(a, 126);
          return (
            <g key={k} transform={`translate(${P(p)}) rotate(${a})`}>
              <path d={runePath(k + 41, 8)} stroke="#f6d98a" strokeWidth={2.2} fill="none" opacity={0.9} strokeLinecap="round" />
            </g>
          );
        })}
      </g>
      {/* armillary orbits (2.5D) */}
      {[28, -28, 90].map((tilt, k) => (
        <g key={k} transform={`rotate(${tilt + frame * (k - 1) * 0.12})`}>
          <ellipse rx={WHEEL_R + 30} ry={(WHEEL_R + 30) * 0.2} fill="none" stroke="url(#pw-gold)" strokeWidth={3} opacity={0.4} />
          {(() => {
            const a = frame * (0.03 + k * 0.012) + k * 2;
            return <circle cx={Math.cos(a) * (WHEEL_R + 30)} cy={Math.sin(a) * (WHEEL_R + 30) * 0.2} r={9} fill="#fff6d8" stroke="#8fe9ff" strokeWidth={3} />;
          })()}
        </g>
      ))}
      {/* hub: sun-star */}
      <g>
        <circle r={104} fill="#0b1240" stroke="url(#pw-gold)" strokeWidth={6} />
        <g transform={`rotate(${frame * 0.4 + speed * 2})`}>
          {Array.from({ length: 8 }, (_, k) => (
            <path key={k} d={`M0,0 L${P(pol((k / 8) * 360 - 11, 40))} L${P(pol((k / 8) * 360, k % 2 ? 78 : 98))} L${P(pol((k / 8) * 360 + 11, 40))}Z`} fill="url(#pw-gold)" stroke="#3a2406" strokeWidth={1.5} />
          ))}
        </g>
        <circle r={30} fill="#7fe9ff" stroke="#fff6d8" strokeWidth={5} />
        <circle r={44 + 6 * pulse + winGlow * 14} fill="#8fe9ff" opacity={0.2 + winGlow * 0.25} />
        <circle cx={-8} cy={-9} r={8} fill="#fff" opacity={0.9} />
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ pointers
export const HunterPointer: React.FC<{ deflect: number; frame: number }> = ({ deflect, frame }) => (
  <g transform={`translate(0 ${-WHEEL_R - 96}) rotate(${deflect})`}>
    <circle r={30} fill="#12060a" stroke="url(#hw-bone)" strokeWidth={5} />
    <path d="M-26,-4 C-34,52 -16,112 0,152 C16,112 34,52 26,-4Z" fill="url(#hw-bone)" stroke="#12060a" strokeWidth={4} />
    <path d="M0,0 C-8,50 -4,100 0,146" stroke="#8e1428" strokeWidth={5} fill="none" opacity={0.7} />
    <circle r={11} fill="#ff2f42" opacity={0.7 + 0.3 * Math.sin(frame * 0.2)} />
    <circle r={4} fill="#fff" />
  </g>
);
export const ProtectorPointer: React.FC<{ deflect: number; frame: number }> = ({ deflect, frame }) => (
  <g transform={`translate(0 ${-WHEEL_R - 96}) rotate(${deflect})`}>
    <path d="M-72,6 C-60,-30 -30,-44 -12,-28 C-30,-24 -44,-8 -54,22Z" fill="url(#pw-gold)" stroke="#3a2406" strokeWidth={2.5} />
    <path d="M72,6 C60,-30 30,-44 12,-28 C30,-24 44,-8 54,22Z" fill="url(#pw-gold)" stroke="#3a2406" strokeWidth={2.5} />
    <path d="M0,-34 L24,0 L0,150 L-24,0Z" fill="url(#pw-gold)" stroke="#3a2406" strokeWidth={4} />
    <path d="M0,-30 L0,142" stroke="#fff6d8" strokeWidth={3} opacity={0.8} />
    <circle cy={2} r={14} fill="#7fe9ff" stroke="#fff6d8" strokeWidth={3.5} opacity={0.85 + 0.15 * Math.sin(frame * 0.2)} />
  </g>
);
export const _tau = TAU;
