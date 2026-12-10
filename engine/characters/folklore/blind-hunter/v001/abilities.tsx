// The Blind Hunter v001 signature abilities (proposed lore — unapproved) with procedural VFX.
import React from 'react';
import { TAU, clamp, sstep } from '../../core/math';
import { AbilityDef, VfxCtx } from '../../core/types';
import { Glow, Ring, env, f2, particles, poly, rnd } from '../../core/vfx';

const dirOf = (c: VfxCtx) => (Math.sin((c.yaw * Math.PI) / 180) >= 0 ? 1 : -1);

const echo: AbilityDef = {
  id: 'echolocation', name: 'Echolocation', nameVi: 'Định vị bằng âm thanh', loreStatus: 'proposed',
  summary: 'A chime from his bells; the returning echoes sketch the world in cold turquoise contours.',
  clip: 'sig1', dur: 72,
  front: (c) => {
    const h = c.sock.head ?? { x: 0, y: -290 };
    const g = c.sock.root ?? { x: 0, y: 0 };
    const rings = [0, 1, 2, 3].map((i) => {
      const k = clamp((c.u - 0.12 - i * 0.12) / 0.55);
      if (k <= 0 || k >= 1) return null;
      return (
        <g key={i}>
          <Ring cx={h.x} cy={h.y + 20} r={20 + k * 330} stroke="#8af0ff" w={2.2 - i * 0.3} op={(1 - k) * 0.85} />
          <Ring cx={g.x} cy={g.y} r={20 + k * 330} sq={c.groundSquash} stroke="#5fd4ff" w={2.4} op={(1 - k) * 0.7} />
        </g>
      );
    });
    const pings = particles(16, 8, (i, a, b, e) => {
      const ang = a * TAU, dist = 90 + b * 220;
      const x = h.x + Math.cos(ang) * dist, y = h.y + 60 + Math.sin(ang) * dist * 0.55;
      const k = clamp((c.u - 0.12 - Math.floor(dist / 100) * 0.0) * 1.0 - dist / 330 * 0.55 - 0.0);
      const lit = sstep(0, 0.12, k) * (1 - sstep(0.25, 0.75, k));
      const w = 10 + e * 22, hh = 8 + a * 26;
      return (
        <g opacity={lit}>
          <path d={`M${f2(x - w)},${f2(y + hh)}v${f2(-hh * 1.6)}h${f2(w * 2)}v${f2(hh * 1.6)}`} fill="none" stroke="#9ff3ff" strokeWidth={1.3} strokeLinecap="round" />
          <path d={`M${f2(x - w)},${f2(y + hh)}h${f2(w * 2)}`} stroke="#4fb8ff" strokeWidth={0.8} />
          <path d={poly([[x, y - hh * 1.6 - 5], [x + 3.5, y - hh * 1.6], [x, y - hh * 1.6 + 5], [x - 3.5, y - hh * 1.6]])} fill="#e6ffff" />
        </g>
      );
    });
    return (
      <g>
        <Glow id={`${c.uid}-eh`} cx={h.x} cy={h.y} r={60} color="#7fe8ff" op={env(c.u, 0.05, 0.2, 0.5, 0.8) * 0.7} />
        {rings}{pings}
        {/* bell chime arcs */}
        {[0, 1, 2].map((i) => c.u < 0.45 && <path key={i} d={`M${f2(h.x - 40 - i * 16)},${f2(h.y + 120)} q${f2(-12 - i * 4)},-24 0,-48`} fill="none" stroke="#dff" strokeWidth={1.4} opacity={(0.8 - i * 0.2) * (1 - c.u * 2)} />)}
      </g>
    );
  },
};

const counter: AbilityDef = {
  id: 'precision-counter', name: 'Precision Counter', nameVi: 'Phản đòn chính xác', loreStatus: 'proposed', weapon: 'drawn',
  summary: 'He lets the strike land on the blade, then answers in one clean line.',
  clip: 'sig2', dur: 50,
  echoes: [{ lag: 3, alpha: 0.3, tint: '#cfe6ff' }, { lag: 6, alpha: 0.16, tint: '#8fb8ff' }],
  behind: (c) => {
    const k = env(c.u, 0.3, 0.38, 0.55, 0.8);
    const p = c.sock.chest ?? { x: 0, y: -180 };
    return <g opacity={k * 0.5}><Ring cx={p.x} cy={p.y} r={150} sq={0.95} stroke="#dbeaff" w={1.2} dash="3 6" />{particles(10, 3, (i, a) => <path d={`M${f2(p.x + (a - 0.5) * 360)},${f2(p.y - 190)}v380`} stroke="#fff" strokeWidth={0.6} opacity={0.25} />)}</g>;
  },
  front: (c) => {
    const e = c.sock.edgeMid ?? { x: 20, y: -170 }, t = c.sock.tip ?? { x: 100, y: -170 };
    const d = dirOf(c);
    const spark = env(c.u, 0.34, 0.37, 0.4, 0.56);
    const rays = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * TAU, l = (14 + rnd(1, i) * 46) * (0.4 + spark);
      return <path key={i} d={`M${f2(e.x)},${f2(e.y)}l${f2(Math.cos(a) * l)},${f2(Math.sin(a) * l)}`} stroke={i % 2 ? '#fff' : '#9fd6ff'} strokeWidth={1.8 - (i % 3) * 0.4} strokeLinecap="round" />;
    });
    const sw = env(c.u, 0.5, 0.56, 0.66, 0.8);
    const cx = e.x, cy = e.y, R = 120;
    return (
      <g>
        <g opacity={spark}>
          <Glow id={`${c.uid}-sp`} cx={e.x} cy={e.y} r={54} color="#bfe2ff" op={1} />
          {rays}
          <circle cx={e.x} cy={e.y} r={4 + spark * 5} fill="#fff" />
        </g>
        {sw > 0 && (
          <g opacity={sw}>
            <defs><linearGradient id={`${c.uid}-sl`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity={0} /><stop offset="0.7" stopColor="#e6f2ff" stopOpacity={0.85} /><stop offset="1" stopColor="#fff" /></linearGradient></defs>
            <path d={`M${f2(cx - d * R)},${f2(cy + 40)} Q${f2(cx + d * 10)},${f2(cy - 90)} ${f2(t.x + d * 40)},${f2(t.y)} Q${f2(cx + d * 10)},${f2(cy - 55)} ${f2(cx - d * R)},${f2(cy + 40)}Z`} fill={`url(#${c.uid}-sl)`} />
          </g>
        )}
        {c.u > 0.5 && c.u < 0.7 && <path d={`M${f2(t.x)},${f2(t.y)}h${f2(d * 160)}`} stroke="#fff" strokeWidth={2} opacity={(0.7 - c.u) * 4} strokeLinecap="round" />}
      </g>
    );
  },
};

const ground: AbilityDef = {
  id: 'ground-sense', name: 'Ground Vibration Sense', nameVi: 'Cảm nhận chấn động', loreStatus: 'proposed', weapon: 'drawn',
  summary: 'Blade planted, palm flat: every footstep within the block draws a pulse back through the earth.',
  clip: 'sig3', dur: 70,
  behind: (c) => {
    const t = c.sock.tip ?? { x: 40, y: 0 };
    const p = { x: t.x, y: Math.min(0, t.y) + 4 };
    const on = env(c.u, 0.2, 0.3, 0.9, 1);
    return (
      <g opacity={on}>
        {[0, 1, 2, 3, 4].map((i) => {
          const k = ((c.f * 0.025 + i / 5) % 1);
          return <Ring key={i} cx={p.x} cy={p.y} r={14 + k * 300} sq={c.groundSquash} stroke={i % 2 ? '#ffb877' : '#ffd9a8'} w={2.4 * (1 - k) + 0.6} op={(1 - k) * 0.85} />;
        })}
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * TAU + rnd(2, i) * 0.5, l = 40 + rnd(3, i) * 130 * sstep(0.2, 0.5, c.u);
          return <path key={i} d={`M${f2(p.x)},${f2(p.y)}l${f2(Math.cos(a) * l * 0.5)},${f2(Math.sin(a) * l * 0.5 * c.groundSquash + 1)}l${f2(Math.cos(a + 0.3) * l * 0.5)},${f2(Math.sin(a + 0.3) * l * 0.5 * c.groundSquash)}`} fill="none" stroke="#2a1a14" strokeWidth={1.6} />;
        })}
        {/* approaching footsteps revealed as pulses from afar */}
        {[0, 1, 2].map((i) => {
          const k = clamp((c.u - 0.4 - i * 0.1) / 0.3);
          const x = p.x + 280 - k * 150 - i * 60, y = p.y + i * 3;
          return k > 0 ? <g key={i} opacity={Math.sin(Math.PI * k)}><Ring cx={x} cy={y} r={6 + k * 24} sq={c.groundSquash} stroke="#ff7a4a" w={2} /><circle cx={x} cy={y - 2} r={3.4} fill="#ff6a3a" /></g> : null;
        })}
      </g>
    );
  },
  front: (c) => {
    const t = c.sock.tip ?? { x: 40, y: 0 };
    const dust = particles(24, 12, (i, a, b, e) => {
      const k = clamp((c.f - 14) / 50 + e * 0.1);
      const px = t.x + (a - 0.5) * 120 * (0.3 + k), py = t.y - Math.sin(Math.PI * clamp(k * 1.3 - b * 0.3)) * (20 + e * 60);
      return <circle cx={px} cy={py} r={1 + e * 2.4} fill="#c9a98a" opacity={env(c.u, 0.2, 0.3, 0.7, 1) * 0.6} />;
    });
    return <g>{dust}<Glow id={`${c.uid}-gp`} cx={t.x} cy={t.y} r={50} color="#ffb877" op={env(c.u, 0.2, 0.3, 0.8, 1) * 0.5} sq={0.4} /></g>;
  },
};

export const abilities: Record<string, AbilityDef> = { [echo.id]: echo, [counter.id]: counter, [ground.id]: ground };
export const abilityOrder = [echo.id, counter.id, ground.id];
