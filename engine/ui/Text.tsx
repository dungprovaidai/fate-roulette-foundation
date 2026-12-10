import React from 'react';
import { clamp, ease } from '../core/math';
import { fonts } from '../theme';

export const DisplayText: React.FC<{
  text: string; size?: number; color?: string; glow?: string; spacing?: number; weight?: 700 | 900; progress?: number; style?: React.CSSProperties; stagger?: boolean;
}> = ({ text, size = 96, color = '#fff', glow = '#ffffff', spacing = 0.06, weight = 900, progress = 1, style, stagger = true }) => {
  const chars = Array.from(text);
  return (
    <div style={{ fontFamily: fonts.display, fontWeight: weight, fontSize: size, color, letterSpacing: `${spacing}em`, textAlign: 'center', whiteSpace: 'pre', lineHeight: 1.05, textShadow: `0 0 ${size * 0.25}px ${glow}99, 0 0 ${size * 0.6}px ${glow}55, 0 4px 0 #00000066`, ...style }}>
      {chars.map((c, i) => {
        const p = stagger ? clamp(progress * (chars.length + 6) - i, 0, 6) / 6 : progress;
        const e = ease.outCubic(clamp(p));
        return (
          <span key={i} style={{ display: 'inline-block', opacity: e, transform: `translateY(${(1 - e) * 26}px) scale(${1 + (1 - e) * 0.25})`, filter: `blur(${(1 - e) * 6}px)` }}>
            {c === ' ' ? '\u00A0' : c}
          </span>
        );
      })}
    </div>
  );
};

export const SmallCaps: React.FC<{ text: string; size?: number; color?: string; spacing?: number; style?: React.CSSProperties; opacity?: number }> = ({ text, size = 30, color = '#fff', spacing = 0.32, style, opacity = 1 }) => (
  <div style={{ fontFamily: fonts.body, fontWeight: 700, fontSize: size, color, letterSpacing: `${spacing}em`, textTransform: 'uppercase', textAlign: 'center', opacity, textShadow: '0 2px 10px #000a', ...style }}>{text}</div>
);

/** Ornamental divider: line - diamond - line. */
export const Rule: React.FC<{ width?: number; color?: string; progress?: number }> = ({ width = 560, color = '#f4c872', progress = 1 }) => (
  <svg width={width} height={28} viewBox={`0 0 ${width} 28`}>
    <g opacity={progress}>
      <path d={`M0,14 H${(width / 2 - 24) * progress}`} stroke={color} strokeWidth={2} />
      <path d={`M${width},14 H${width - (width / 2 - 24) * progress}`} stroke={color} strokeWidth={2} />
      <path d={`M${width / 2},2 L${width / 2 + 12},14 L${width / 2},26 L${width / 2 - 12},14Z`} fill={color} />
    </g>
  </svg>
);
