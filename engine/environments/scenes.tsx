// Reusable cinematic environments. Every layer is infinite (tiled) and parallax-driven by a single `scroll` value,
// so chase speed, camera pans and foot-planting stay consistent. All procedural, seeded and frame-independent.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { DEG, hash, noise1, rng, wrap } from '../core/math';
import { W, H } from '../theme';

export type EnvKind = 'alley' | 'forest' | 'temple';
export interface EnvProps { scroll?: number; groundY?: number; seed?: number; mood?: number }

const Layer: React.FC<{ tile: number; depth: number; scroll: number; draw: (i: number) => React.ReactNode; y?: number }> = ({ tile, depth, scroll, draw, y = 0 }) => {
  const off = -scroll * depth;
  const first = Math.floor(-off / tile) - 0;
  const n = Math.ceil(W / tile) + 2;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(0 ${y})`}>
        {Array.from({ length: n }, (_, k) => {
          const i = first + k - 1;
          return (
            <g key={i} transform={`translate(${off + i * tile} 0)`}>
              {draw(i)}
            </g>
          );
        })}
      </g>
    </svg>
  );
};

const Sky: React.FC<{ stops: [number, string][]; moon?: { x: number; y: number; r: number; color: string; halo: string } }> = ({ stops, moon }) => (
  <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
    <defs>
      <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
        {stops.map(([o, c], i) => (
          <stop key={i} offset={o} stopColor={c} />
        ))}
      </linearGradient>
      {moon && (
        <radialGradient id="halo">
          <stop offset="0" stopColor={moon.halo} stopOpacity="0.8" />
          <stop offset="0.25" stopColor={moon.halo} stopOpacity="0.28" />
          <stop offset="1" stopColor={moon.halo} stopOpacity="0" />
        </radialGradient>
      )}
    </defs>
    <rect width={W} height={H} fill="url(#sky)" />
    {moon && (
      <>
        <circle cx={moon.x} cy={moon.y} r={moon.r * 5} fill="url(#halo)" />
        <circle cx={moon.x} cy={moon.y} r={moon.r} fill={moon.color} />
        <circle cx={moon.x - moon.r * 0.3} cy={moon.y - moon.r * 0.2} r={moon.r * 0.22} fill="#00000014" />
        <circle cx={moon.x + moon.r * 0.35} cy={moon.y + moon.r * 0.3} r={moon.r * 0.3} fill="#00000010" />
      </>
    )}
  </svg>
);

const Clouds: React.FC<{ scroll: number; color: string; y: number; opacity?: number }> = ({ scroll, color, y, opacity = 0.5 }) => {
  const frame = useCurrentFrame();
  return (
    <Layer
      tile={1500}
      depth={0.03}
      scroll={scroll + frame * 2.2}
      y={y}
      draw={(i) => (
        <g opacity={opacity}>
          {Array.from({ length: 5 }, (_, k) => {
            const r = rng(i * 91 + k * 7 + 3);
            const x = r() * 1500;
            const yy = r() * 220;
            return <ellipse key={k} cx={x} cy={yy} rx={260 + r() * 260} ry={26 + r() * 30} fill={color} />;
          })}
        </g>
      )}
    />
  );
};

const wetGround = (groundY: number, top: string, bottom: string, reflect: string) => (
  <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
    <defs>
      <linearGradient id="gnd" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
      <linearGradient id="gndr" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={reflect} stopOpacity="0.35" />
        <stop offset="1" stopColor={reflect} stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect x={0} y={groundY} width={W} height={H - groundY} fill="url(#gnd)" />
    <rect x={0} y={groundY} width={W} height={260} fill="url(#gndr)" />
  </svg>
);

// ------------------------------------------------------------------ ALLEY
export const NeonAlley: React.FC<EnvProps> = ({ scroll = 0, groundY = 1480, seed = 1 }) => {
  const frame = useCurrentFrame();
  const neon = ['#ff3d7f', '#3de7ff', '#ffb02e', '#a56bff'];
  return (
    <AbsoluteFill>
      <Sky stops={[[0, '#070a1e'], [0.45, '#1b1440'], [0.72, '#4a1b4f'], [1, '#7a2a52']]} moon={{ x: 760, y: 330, r: 70, color: '#dfe8ff', halo: '#8aa4ff' }} />
      <Clouds scroll={scroll} color="#2b2058" y={180} />
      {/* far skyline */}
      <Layer tile={1400} depth={0.07} scroll={scroll} draw={(i) => {
        const r = rng(i * 31 + seed);
        let x = 0;
        const out: React.ReactNode[] = [];
        let k = 0;
        while (x < 1400) {
          const w = 90 + r() * 140;
          const h = 520 + r() * 520;
          out.push(<rect key={k} x={x} y={groundY - h} width={w} height={h + 200} fill="#120d2e" />);
          for (let wy = groundY - h + 24; wy < groundY - 160; wy += 34) for (let wx = x + 10; wx < x + w - 14; wx += 24) if (r() < 0.22) out.push(<rect key={`${k}-${wx}-${wy}`} x={wx} y={wy} width={9} height={14} fill="#ffcf7a" opacity={0.55} />);
          if (r() < 0.3) out.push(<rect key={`a${k}`} x={x + w / 2} y={groundY - h - 90} width={3} height={90} fill="#120d2e" />);
          x += w + 4;
          k++;
        }
        return out;
      }} />
      {/* haze between layers */}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, transparent 38%, rgba(120,40,110,0.28) 70%, transparent 82%)' }} />
      {/* mid buildings with fire escapes & neon */}
      <Layer tile={1500} depth={0.22} scroll={scroll} draw={(i) => {
        const r = rng(i * 57 + seed * 3);
        const out: React.ReactNode[] = [];
        let x = 0;
        let k = 0;
        while (x < 1500) {
          const w = 260 + r() * 220;
          const top = 300 + r() * 380;
          out.push(<rect key={`b${k}`} x={x} y={top} width={w} height={groundY - top + 100} fill={k % 2 ? '#1a1238' : '#171030'} />);
          out.push(<rect key={`e${k}`} x={x} y={top} width={w} height={10} fill="#2b2058" />);
          // windows
          for (let wy = top + 50; wy < groundY - 200; wy += 78) for (let wx = x + 28; wx < x + w - 44; wx += 62) {
            const lit = r() < 0.28;
            out.push(<rect key={`w${k}-${wx}-${wy}`} x={wx} y={wy} width={30} height={46} fill={lit ? '#ffc874' : '#0c0820'} opacity={lit ? 0.85 : 1} />);
          }
          // fire escape
          if (r() < 0.6) for (let fy = top + 120; fy < groundY - 220; fy += 156) {
            out.push(<path key={`f${k}-${fy}`} d={`M${x + 20},${fy} h${w - 40} M${x + 20},${fy} l${(w - 40) / 2},60 l${(w - 40) / 2},-60`} stroke="#0a0620" strokeWidth={4} fill="none" />);
          }
          // neon sign
          if (r() < 0.55) {
            const c = neon[Math.floor(r() * neon.length)];
            const sy = top + 140 + r() * 260;
            const on = hash(Math.floor(frame / 4) + k * 13 + i * 71) > 0.06 ? 1 : 0.25;
            out.push(
              <g key={`n${k}`} opacity={on}>
                <rect x={x + w - 70} y={sy} width={28} height={150} rx={6} fill={c} opacity={0.2} transform="scale(1.6 1.15) translate(-60 -20)" />
                <rect x={x + w - 54} y={sy} width={10} height={150} rx={5} fill={c} />
                <rect x={x + w - 51} y={sy + 4} width={4} height={142} rx={2} fill="#fff" opacity={0.8} />
              </g>,
            );
          }
          x += w + 18;
          k++;
        }
        return out;
      }} />
      {/* near alley wall with pipes, doors, lamps */}
      <Layer tile={1300} depth={0.62} scroll={scroll} draw={(i) => {
        const r = rng(i * 17 + seed * 11);
        const out: React.ReactNode[] = [];
        out.push(<rect key="wall" x={0} y={560} width={1300} height={groundY - 560 + 60} fill="#211632" />);
        for (let by = 580; by < groundY; by += 34) {
          out.push(<path key={`br${by}`} d={`M0,${by} H1300`} stroke="#120a22" strokeWidth={3} opacity={0.7} />);
        }
        for (let b = 0; b < 40; b++) {
          const bx = r() * 1300;
          const by = 580 + Math.floor(r() * ((groundY - 600) / 34)) * 34;
          out.push(<rect key={`bk${b}`} x={bx} y={by} width={58} height={30} fill={r() < 0.5 ? '#2d1d3e' : '#1a1028'} opacity={0.8} />);
        }
        const doorX = 160 + r() * 200;
        out.push(<rect key="door" x={doorX} y={groundY - 400} width={150} height={400} fill="#0f0a1c" stroke="#3a2858" strokeWidth={6} />);
        out.push(<rect key="dl" x={doorX + 20} y={groundY - 380} width={110} height={120} fill="#ffb86b" opacity={0.18} />);
        out.push(<path key="pipe" d={`M${600 + r() * 100},300 V${groundY} `} stroke="#150e24" strokeWidth={34} />);
        out.push(<path key="pipe2" d={`M${700 + r() * 300},560 V${groundY}`} stroke="#1a122b" strokeWidth={20} />);
        // poster
        out.push(<rect key="poster" x={doorX + 420} y={groundY - 520} width={120} height={170} fill="#5a2142" opacity={0.7} transform={`rotate(${-3 + r() * 6} ${doorX + 480} ${groundY - 430})`} />);
        out.push(<text key="ptx" x={doorX + 436} y={groundY - 440} fontSize={34} fontFamily="serif" fill="#e9c7ff" opacity={0.7}>?</text>);
        // wall lamp
        const lx = 900 + r() * 200;
        out.push(<rect key="lamp" x={lx - 6} y={groundY - 520} width={12} height={34} fill="#0b0716" />);
        out.push(<path key="lampa" d={`M${lx - 30},${groundY - 486} h60 l-12,24 h-36z`} fill="#0b0716" />);
        return out;
      }} />
      {wetGround(groundY, '#1a1230', '#07050f', '#ff4f9a')}
      {/* ground details: lane marks + puddles w/ reflections */}
      <Layer tile={900} depth={1} scroll={scroll} y={0} draw={(i) => {
        const r = rng(i * 5 + seed);
        return (
          <g>
            {Array.from({ length: 3 }, (_, k) => {
              const px = r() * 800;
              const py = groundY + 60 + r() * 300;
              const rx = 90 + r() * 160;
              return (
                <g key={k}>
                  <ellipse cx={px} cy={py} rx={rx} ry={rx * 0.09} fill="#3b2a66" opacity={0.55} />
                  <ellipse cx={px} cy={py} rx={rx * 0.6} ry={rx * 0.04} fill="#ff6aa8" opacity={0.22} />
                </g>
              );
            })}
            <path d={`M0,${groundY + 12} H900`} stroke="#3a2a66" strokeWidth={4} opacity={0.5} />
            {Array.from({ length: 5 }, (_, k) => (
              <path key={`m${k}`} d={`M${k * 190},${groundY + 230} h90`} stroke="#4a3a82" strokeWidth={5} opacity={0.35} />
            ))}
          </g>
        );
      }} />
      {/* foreground silhouettes */}
      <Layer tile={2600} depth={1.45} scroll={scroll} draw={(i) => {
        const r = rng(i * 101 + seed * 7);
        const x1 = 300 + r() * 600;
        const x2 = 1500 + r() * 800;
        return (
          <g fill="#04030a">
            <rect x={x1} y={groundY - 700} width={26} height={760} />
            <rect x={x1 - 50} y={groundY - 720} width={130} height={26} />
            <rect x={x2} y={groundY - 120} width={260} height={180} rx={8} />
            <rect x={x2 - 8} y={groundY - 140} width={276} height={24} />
            <path d={`M${x2 + 330},${groundY + 60} v-60 h60 v60z`} />
          </g>
        );
      }} />
      <AbsoluteFill>
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
          {[0, 1, 2].map((k) => {
            const x = wrap(300 + k * 520 - scroll * 0.62, 1300 * 2) - 200;
            return <circle key={k} cx={x} cy={groundY - 480 + (k % 2) * 20} r={130 + noise1(frame * 0.4 + k, k) * 8} fill="#ffb86b" opacity={0.12} />;
          })}
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ FOREST
function tree(r: () => number, x: number, y: number, len: number, ang: number, w: number, depth: number, out: React.ReactNode[], key: string, col: string) {
  const x2 = x + Math.sin(ang * DEG) * len;
  const y2 = y - Math.cos(ang * DEG) * len;
  const bend = (r() - 0.5) * len * 0.35;
  out.push(<path key={key} d={`M${x.toFixed(0)},${y.toFixed(0)} Q${((x + x2) / 2 + bend).toFixed(0)},${((y + y2) / 2).toFixed(0)} ${x2.toFixed(0)},${y2.toFixed(0)}`} stroke={col} strokeWidth={w} strokeLinecap="round" fill="none" />);
  if (depth <= 0) return;
  const n = depth > 2 ? 2 : 2 + (r() < 0.4 ? 1 : 0);
  for (let i = 0; i < n; i++) tree(r, x2, y2, len * (0.62 + r() * 0.18), ang + (i - (n - 1) / 2) * (34 + r() * 24) + (r() - 0.5) * 20, w * 0.62, depth - 1, out, `${key}${i}`, col);
}
export const HauntedForest: React.FC<EnvProps> = ({ scroll = 0, groundY = 1500, seed = 1 }) => {
  const frame = useCurrentFrame();
  const mk = (tile: number, depth: number, col: string, count: number, scale: number, base: number) => (
    <Layer tile={tile} depth={depth} scroll={scroll} draw={(i) => {
      const r = rng(i * 131 + seed * 5 + Math.round(depth * 100));
      const out: React.ReactNode[] = [];
      for (let k = 0; k < count; k++) tree(r, (k + 0.2 + r() * 0.6) * (tile / count), base, (240 + r() * 160) * scale, (r() - 0.5) * 8, 30 * scale, 4, out, `t${k}`, col);
      return out;
    }} />
  );
  return (
    <AbsoluteFill>
      <Sky stops={[[0, '#02060a'], [0.5, '#0a1c24'], [0.8, '#14333a'], [1, '#0a1a1e']]} moon={{ x: 300, y: 380, r: 110, color: '#e8f4ee', halo: '#7fd9c8' }} />
      <Clouds scroll={scroll} color="#0f2a33" y={260} opacity={0.5} />
      {mk(1500, 0.08, '#0d2a30', 7, 0.8, groundY - 120)}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, transparent 45%, rgba(90,190,170,0.22) 75%, transparent 90%)' }} />
      {mk(1500, 0.2, '#0a1f25', 5, 1.05, groundY - 60)}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, transparent 55%, rgba(70,160,150,0.16) 80%, transparent 95%)' }} />
      {mk(1700, 0.45, '#071418', 3, 1.45, groundY - 10)}
      {wetGround(groundY - 6, '#0b1d1a', '#030706', '#7fffd4')}
      {/* grass + roots on ground plane */}
      <Layer tile={1000} depth={1} scroll={scroll} draw={(i) => {
        const r = rng(i * 7 + seed * 19);
        return (
          <g>
            {Array.from({ length: 36 }, (_, k) => {
              const gx = r() * 1000;
              const gy = groundY + r() * 24;
              const h = 20 + r() * 50;
              return <path key={k} d={`M${gx},${gy} q${(r() - 0.5) * 20},${-h * 0.6} ${(r() - 0.5) * 30},${-h}`} stroke="#12332c" strokeWidth={4} fill="none" strokeLinecap="round" />;
            })}
            {Array.from({ length: 4 }, (_, k) => {
              const rx = r() * 900;
              return <path key={`r${k}`} d={`M${rx},${groundY + 8} q40,-50 90,-14 t80,16`} stroke="#050d0c" strokeWidth={16} fill="none" strokeLinecap="round" />;
            })}
            {Array.from({ length: 3 }, (_, k) => {
              const sx = 100 + r() * 800;
              return (
                <g key={`s${k}`} fill="#061110">
                  <path d={`M${sx},${groundY + 200 + k * 40} v-90 q0,-40 38,-40 t38,40 v90z`} stroke="#14322d" strokeWidth={3} />
                </g>
              );
            })}
          </g>
        );
      }} />
      {/* foreground dead branches */}
      <Layer tile={2400} depth={1.5} scroll={scroll} draw={(i) => {
        const r = rng(i * 313 + seed);
        const out: React.ReactNode[] = [];
        tree(r, 400 + r() * 400, H + 40, 520, (r() - 0.5) * 10, 80, 4, out, 'fg', '#020605');
        tree(r, 1600 + r() * 500, -40 + 0, 0, 0, 0, 0, out, 'fg2', '#020605');
        return out;
      }} />
      {/* wisps */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
        {Array.from({ length: 14 }, (_, k) => {
          const x = wrap(hash(k * 9) * 1400 - scroll * (0.5 + hash(k) * 0.4) + Math.sin(frame * 0.02 + k) * 40, 1500) - 200;
          const y = groundY - 220 - hash(k * 3) * 420 + Math.sin(frame * 0.03 + k * 2) * 28;
          return (
            <g key={k}>
              <circle cx={x} cy={y} r={26} fill="#7fffd4" opacity={0.08} />
              <circle cx={x} cy={y} r={6} fill="#c9fff0" opacity={0.7 + 0.3 * Math.sin(frame * 0.1 + k)} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ TEMPLE
const pagodaRoof = (cx: number, y: number, w: number, h: number, col: string, key: string) => (
  <path key={key} d={`M${cx - w * 0.62},${y + h * 0.15} Q${cx - w * 0.5},${y + h * 0.5} ${cx - w * 0.38},${y + h * 0.5} L${cx - w * 0.2},${y} H${cx + w * 0.2} L${cx + w * 0.38},${y + h * 0.5} Q${cx + w * 0.5},${y + h * 0.5} ${cx + w * 0.62},${y + h * 0.15} Q${cx + w * 0.52},${y + h} ${cx},${y + h} Q${cx - w * 0.52},${y + h} ${cx - w * 0.62},${y + h * 0.15}Z`} fill={col} />
);
export const HollowTemple: React.FC<EnvProps> = ({ scroll = 0, groundY = 1420, seed = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Sky stops={[[0, '#05071a'], [0.5, '#161b4a'], [0.78, '#3a2a6a'], [1, '#2a1d44']]} moon={{ x: 540, y: 420, r: 150, color: '#f3f0ff', halo: '#a9b4ff' }} />
      <Clouds scroll={scroll} color="#2a2f6e" y={300} opacity={0.55} />
      {/* far mountains */}
      <Layer tile={1600} depth={0.05} scroll={scroll} draw={(i) => {
        const r = rng(i * 23 + seed);
        let d = `M0,${groundY}`;
        for (let x = 0; x <= 1600; x += 100) d += ` L${x},${groundY - 260 - r() * 340}`;
        return <path d={d + ` L1600,${groundY}Z`} fill="#141a48" opacity={0.9} />;
      }} />
      {/* central pagoda */}
      <Layer tile={1500} depth={0.15} scroll={scroll} draw={(i) => {
        const cx = 750;
        const out: React.ReactNode[] = [];
        const col = '#0c0f2e';
        out.push(<rect key="base" x={cx - 260} y={groundY - 120} width={520} height={160} fill={col} />);
        for (let k = 0; k < 4; k++) {
          const w = 520 - k * 100;
          const y = groundY - 140 - k * 150;
          out.push(<rect key={`b${k}`} x={cx - w * 0.3} y={y - 90} width={w * 0.6} height={110} fill={col} />);
          out.push(<rect key={`wd${k}`} x={cx - w * 0.07} y={y - 70} width={w * 0.14} height={60} fill="#ffb86b" opacity={0.6} />);
          out.push(pagodaRoof(cx, y - 120, w * 1.5, 70, '#080a22', `r${k}`));
        }
        out.push(<path key="fin" d={`M${cx},${groundY - 790} v-120`} stroke="#080a22" strokeWidth={8} />);
        void i;
        return out;
      }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, transparent 50%, rgba(120,110,230,0.22) 76%, transparent 90%)' }} />
      {/* courtyard pillars + lanterns */}
      <Layer tile={1000} depth={0.5} scroll={scroll} draw={(i) => {
        const out: React.ReactNode[] = [];
        for (const px of [100, 600]) {
          out.push(<rect key={`p${px}`} x={px - 26} y={groundY - 620} width={52} height={640} fill="#3a1226" />);
          out.push(<rect key={`pc${px}`} x={px - 26} y={groundY - 620} width={52} height={10} fill="#7a2a44" />);
          out.push(<rect key={`pb${px}`} x={px - 40} y={groundY - 24} width={80} height={30} fill="#171a40" />);
        }
        out.push(<path key="beam" d={`M0,${groundY - 640} H1000`} stroke="#2a0d1c" strokeWidth={44} />);
        out.push(<path key="beam2" d={`M0,${groundY - 580} H1000`} stroke="#3a1226" strokeWidth={14} />);
        // hanging lanterns
        for (const lx of [350, 850]) {
          out.push(<path key={`c${lx}`} d={`M${lx},${groundY - 620} v70`} stroke="#0a0820" strokeWidth={3} />);
          out.push(<rect key={`l${lx}`} x={lx - 24} y={groundY - 550} width={48} height={64} rx={14} fill="#ff6a3a" opacity={0.95} />);
          out.push(<rect key={`lg${lx}`} x={lx - 12} y={groundY - 538} width={24} height={40} rx={8} fill="#ffe0a0" opacity={0.9} />);
        }
        void i;
        return out;
      }} />
      {/* stone floor with perspective */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="tf" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#2a2a5e" />
            <stop offset="1" stopColor="#0b0b22" />
          </linearGradient>
        </defs>
        <rect y={groundY} width={W} height={H - groundY} fill="url(#tf)" />
        {Array.from({ length: 9 }, (_, k) => {
          const y = groundY + Math.pow(k / 8, 1.8) * (H - groundY);
          return <path key={k} d={`M0,${y} H${W}`} stroke="#5a5aa0" strokeOpacity={0.22} strokeWidth={2 + k * 0.5} />;
        })}
        {Array.from({ length: 15 }, (_, k) => {
          const bx = wrap(k * 220 - scroll, W + 600) - 300;
          return <path key={`v${k}`} d={`M${W / 2 + (bx - W / 2) * 0.35},${groundY} L${bx},${H}`} stroke="#5a5aa0" strokeOpacity={0.18} strokeWidth={2} />;
        })}
        <ellipse cx={W / 2} cy={groundY + 190} rx={520} ry={90} fill="#9aa4ff" opacity={0.06} />
      </svg>
      {/* stone lanterns foreground */}
      <Layer tile={1800} depth={1.1} scroll={scroll} draw={(i) => {
        void i;
        return (
          <g fill="#06061a">
            <rect x={140} y={groundY + 40} width={70} height={14} />
            <rect x={160} y={groundY - 120} width={30} height={170} />
            <rect x={130} y={groundY - 190} width={90} height={76} rx={6} />
            <path d={`M110,${groundY - 190} L175,${groundY - 250} L240,${groundY - 190}Z`} />
            <rect x={150} y={groundY - 170} width={50} height={34} fill="#ffb86b" opacity={0.85} />
          </g>
        );
      }} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
        {[350, 850].map((lx, k) => {
          const x = wrap(lx - scroll * 0.5, 1000) + 0;
          return [0, 1].map((m) => <circle key={`${k}${m}`} cx={x + m * 1000 - 400} cy={groundY - 520} r={180 + noise1(frame * 0.4 + k, k) * 12} fill="#ff8a4a" opacity={0.14} />);
        })}
      </svg>
    </AbsoluteFill>
  );
};

export const Environment: React.FC<EnvProps & { kind: EnvKind }> = ({ kind, ...p }) =>
  kind === 'alley' ? <NeonAlley {...p} /> : kind === 'forest' ? <HauntedForest {...p} /> : <HollowTemple {...p} />;
export const defaultGround: Record<EnvKind, number> = { alley: 1330, forest: 1350, temple: 1290 };
