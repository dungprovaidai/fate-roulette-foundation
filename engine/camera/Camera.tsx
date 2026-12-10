import React, { createContext, useContext } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { DEG, ease, EaseName, fbm1, lerp, invLerp, clamp } from '../core/math';
import { W, H } from '../theme';

export interface CamKey {
  f: number;
  x?: number;
  y?: number;
  zoom?: number;
  rot?: number;
  /** easing of the segment arriving at this key */
  e?: EaseName;
}
export interface CamShake {
  f: number;
  amp: number;
  dur?: number;
  freq?: number;
}
export interface CamState {
  x: number;
  y: number;
  zoom: number;
  rot: number;
}
const CamCtx = createContext<CamState>({ x: 0, y: 0, zoom: 1, rot: 0 });
export const useCamera = () => useContext(CamCtx);

export function evalCamera(keys: CamKey[], frame: number, shakes: CamShake[] = [], handheld = 0): CamState {
  const base: CamState = { x: 0, y: 0, zoom: 1, rot: 0 };
  const sorted = keys.length ? keys : [{ f: 0 }];
  const props: (keyof CamState)[] = ['x', 'y', 'zoom', 'rot'];
  for (const p of props) {
    let val = base[p];
    let last: { f: number; v: number } | null = null;
    for (const k of sorted) {
      const kv = k[p];
      if (kv === undefined) continue;
      if (!last) {
        val = kv;
        last = { f: k.f, v: kv };
        if (frame < k.f) break;
        continue;
      }
      if (frame >= last.f && frame <= k.f) {
        const t = clamp(invLerp(last.f, k.f, frame));
        val = lerp(last.v, kv, ease[k.e ?? 'inOutCubic'](t));
        last = { f: k.f, v: kv };
        break;
      }
      val = kv;
      last = { f: k.f, v: kv };
    }
    base[p] = val;
  }
  // handheld micro-motion (noise driven, deterministic)
  if (handheld > 0) {
    base.x += fbm1(frame * 0.045, 11) * 9 * handheld;
    base.y += fbm1(frame * 0.05, 23) * 9 * handheld;
    base.rot += fbm1(frame * 0.03, 37) * 0.5 * handheld;
  }
  for (const s of shakes) {
    const d = frame - s.f;
    const dur = s.dur ?? 14;
    if (d < 0 || d > dur) continue;
    const fall = Math.pow(1 - d / dur, 2.2);
    const fr = s.freq ?? 0.9;
    base.x += fbm1(frame * fr, 51, 2) * s.amp * fall * 2;
    base.y += fbm1(frame * fr, 77, 2) * s.amp * fall * 2;
    base.rot += fbm1(frame * fr, 91, 2) * s.amp * 0.04 * fall;
  }
  return base;
}

/** Wraps a scene in a virtual camera: pan/zoom/roll keys + handheld noise + impact shakes. */
export const Camera: React.FC<{
  keys?: CamKey[];
  shakes?: CamShake[];
  handheld?: number;
  children: React.ReactNode;
  originY?: number;
}> = ({ keys = [], shakes = [], handheld = 0.4, children, originY = H / 2 }) => {
  const frame = useCurrentFrame();
  const c = evalCamera(keys, frame, shakes, handheld);
  const cx = W / 2;
  return (
    <CamCtx.Provider value={c}>
      <AbsoluteFill
        style={{
          transformOrigin: `${cx}px ${originY}px`,
          transform: `translate(${-c.x}px, ${-c.y}px) rotate(${c.rot * 1}deg) scale(${c.zoom})`,
        }}
      >
        {children}
      </AbsoluteFill>
    </CamCtx.Provider>
  );
};
export const _unusedDeg = DEG;
