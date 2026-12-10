// Portrait, turnaround and design-sheet compositions. They render the SAME character model used in animation.
// No text is baked into portraits; sheets contain geometry only (labels live in the studio UI).
import React from 'react';
import type { Cam, CharacterPackage, CharacterProps } from './types';
import { VIEW_YAW } from './types';

export const camBox = (cam: Cam, aspect = 1) => {
  const w = cam.h * aspect;
  return `${cam.cx - w / 2} ${cam.cy - cam.h / 2} ${w} ${cam.h}`;
};

/** Character fragment framed by a camera box (nested <svg> so it can be tiled in sheets). */
export const CharacterView: React.FC<{ pkg: CharacterPackage; cam: Cam; x?: number; y?: number; w: number; h: number; props: CharacterProps; bg?: string }> = ({ pkg, cam, x = 0, y = 0, w, h, props, bg }) => (
  <svg x={x} y={y} width={w} height={h} viewBox={camBox(cam, w / h)} overflow="hidden">
    {bg && <rect x={cam.cx - cam.h * 3} y={cam.cy - cam.h * 3} width={cam.h * 6} height={cam.h * 6} fill={bg} />}
    <pkg.Component {...props} x={0} y={0} scale={1} shadow={props.shadow ?? false} />
  </svg>
);

export const portraitProps = (pkg: CharacterPackage, frame = 0): CharacterProps => ({
  frame, yaw: 28, clip: 'idle', expression: 'neutral', weapon: 'drawn', lighting: 'cinematic', shadow: false, instanceId: 'p', ...(PORTRAIT_OVERRIDES[pkg.id] ?? {}),
});
const PORTRAIT_OVERRIDES: Record<string, Partial<CharacterProps>> = { poseidon: { weapon: 'stowed', yaw: 24 }, 'toy-general': { yaw: 24 }, kraken: { yaw: 18 }, boogeyman: { yaw: 22 } };
export const setPortraitOverride = (id: string, o: Partial<CharacterProps>) => { PORTRAIT_OVERRIDES[id] = o; };

/** Square 1024 portrait, transparent background, consistent framing from pkg.cams.portrait. */
export const PortraitSvg: React.FC<{ pkg: CharacterPackage; size?: number; frame?: number; props?: Partial<CharacterProps> }> = ({ pkg, size = 1024, frame = 14, props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
    <CharacterView pkg={pkg} cam={pkg.cams.portrait} w={size} h={size} props={{ ...portraitProps(pkg, frame), ...props }} />
  </svg>
);

export const TURNAROUND: { name: string; yaw: number }[] = [
  { name: 'front', yaw: VIEW_YAW.front }, { name: 'threeQuarter', yaw: VIEW_YAW.threeQuarter }, { name: 'side', yaw: VIEW_YAW.side }, { name: 'back', yaw: VIEW_YAW.back },
];
export const TurnaroundSvg: React.FC<{ pkg: CharacterPackage; cell?: number; lighting?: string; frame?: number; instance?: string; props?: Partial<CharacterProps> }> = ({ pkg, cell = 420, lighting = 'neutral', frame = 20, instance = 't', props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={cell * 4} height={cell * 1.35} viewBox={`0 0 ${cell * 4} ${cell * 1.35}`}>
    {TURNAROUND.map((v, i) => (
      <CharacterView key={v.name} pkg={pkg} cam={{ ...pkg.cams.full, h: pkg.cams.full.h * 1.02 }} x={i * cell} w={cell} h={cell * 1.35} props={{ frame, yaw: v.yaw, lighting, shadow: true, instanceId: `${instance}${i}`, weapon: 'drawn', ...props }} />
    ))}
  </svg>
);

/** Design sheet: hero 3/4, turnaround row, expression close-ups and ability frames, all from the live model. */
export const DesignSheetSvg: React.FC<{ pkg: CharacterPackage }> = ({ pkg }) => {
  const W = 2400, H = 1500;
  const exprs = pkg.expressions.slice(0, 8);
  const cellW = 300;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <defs>
        <linearGradient id="dsbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#15131f" /><stop offset="1" stopColor="#0a0a12" /></linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#dsbg)" />
      <rect x={30} y={30} width={W - 60} height={H - 60} fill="none" stroke="#ffffff22" strokeWidth={2} />
      <CharacterView pkg={pkg} cam={{ ...pkg.cams.full, h: pkg.cams.full.h * 1.05 }} x={60} y={60} w={880} h={1000} props={{ frame: 18, yaw: 38, lighting: 'cinematic', shadow: true, instanceId: 'h' }} />
      {TURNAROUND.map((v, i) => (
        <CharacterView key={v.name} pkg={pkg} cam={{ ...pkg.cams.full, h: pkg.cams.full.h * 1.04 }} x={980 + i * 345} y={60} w={345} h={560} props={{ frame: 18, yaw: v.yaw, lighting: 'neutral', shadow: true, instanceId: `d${i}` }} />
      ))}
      {exprs.map((e, i) => (
        <CharacterView key={e} pkg={pkg} cam={pkg.cams.face} x={980 + (i % 4) * 345} y={650 + Math.floor(i / 4) * 235} w={330} h={225} props={{ frame: 30, yaw: 14, expression: e, lighting: 'cinematic', instanceId: `e${i}` }} bg="#0e0d16" />
      ))}
      {pkg.abilities.slice(0, 4).map((a, i) => (
        <CharacterView key={a.id} pkg={pkg} cam={{ ...pkg.cams.full, h: pkg.cams.full.h * 1.25, cx: pkg.cams.full.cx }} x={60 + i * 560} y={1090} w={cellW + 220} h={380} props={{ frame: a.contact + 2, yaw: 38, lighting: 'cinematic', ability: { id: a.id, start: 0 }, instanceId: `a${i}` }} bg="#0e0d16" />
      ))}
      {pkg.palette.map((p, i) => (
        <rect key={p.hex + i} x={2300 - 60 * ((i % 1) + 1)} y={60 + i * 62} width={46} height={46} rx={6} fill={p.hex} stroke="#ffffff55" strokeWidth={2} />
      ))}
    </svg>
  );
};
