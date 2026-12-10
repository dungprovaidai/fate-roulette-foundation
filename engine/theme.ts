// Shared look-and-feel tokens. Art direction is provisional until the owner approves it (SERIES.md).
import '@fontsource/playfair-display/latin-700.css';
import '@fontsource/playfair-display/vietnamese-700.css';
import '@fontsource/playfair-display/latin-900.css';
import '@fontsource/playfair-display/vietnamese-900.css';
import '@fontsource/be-vietnam-pro/latin-500.css';
import '@fontsource/be-vietnam-pro/vietnamese-500.css';
import '@fontsource/be-vietnam-pro/latin-700.css';
import '@fontsource/be-vietnam-pro/vietnamese-700.css';
import { useEffect, useState } from 'react';
import { cancelRender, continueRender, delayRender } from 'remotion';

export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const fonts = {
  display: "'Playfair Display', 'Times New Roman', serif",
  body: "'Be Vietnam Pro', system-ui, sans-serif",
};

export const palette = {
  hunter: { main: '#e0304a', deep: '#5a0a1c', glow: '#ff6a5a', bone: '#eadfc8', void: '#08020a', metal: '#2a1a22' },
  protector: { main: '#f4c872', deep: '#1b2a6b', glow: '#8fe9ff', bone: '#fff4d6', void: '#050a24', metal: '#7a5a22' },
  neutral: { ink: '#06060c', moon: '#bcd4ff', warm: '#ffb45a', viewer: '#f2a72c' },
} as const;

/** Blocks the render until web fonts are decoded (deterministic text metrics). */
export function useFontsReady() {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all([
      document.fonts.load("900 60px 'Playfair Display'", 'Việt Nam ƯỜ ẾẬ'),
      document.fonts.load("700 60px 'Playfair Display'", 'Việt Nam ƯỜ ẾẬ'),
      document.fonts.load("700 40px 'Be Vietnam Pro'", 'Việt Nam ƯỜ ẾẬ'),
      document.fonts.load("500 40px 'Be Vietnam Pro'", 'Việt Nam ƯỜ ẾẬ'),
    ])
      .then(() => continueRender(handle))
      .catch((e) => cancelRender(e));
  }, [handle]);
}
