import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { W, H } from '../theme';
import { HumanoidDesign, HumanoidRig, PropKind, Placement } from './HumanoidRig';
import { Pose, PoseFn } from './skeleton';
import { ClipSeg, trackPoseFn } from '../motion/track';

export interface ActorProps extends Placement {
  design: HumanoidDesign;
  track?: ClipSeg[];
  poseAt?: PoseFn;
  /** override local time (e.g. hit-stop remap); defaults to current frame */
  t?: number;
  prop?: PropKind;
  rim?: string;
  shadow?: boolean;
  opacity?: number;
  expression?: Partial<Pose>;
  glowUnder?: string;
}

/** A humanoid placed in screen space with a contact shadow. Everything is derived from the current frame. */
export const HumanoidActor: React.FC<ActorProps> = ({ design, track, poseAt, t, prop = 'none', rim = '#9fc4ff', shadow = true, opacity = 1, expression, glowUnder, x, y, scale, facing }) => {
  const frame = useCurrentFrame();
  const time = t ?? frame;
  const fn = poseAt ?? trackPoseFn(track ?? [{ clip: 'idle', from: 0 }]);
  return (
    <AbsoluteFill style={{ opacity }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {shadow && (
          <>
            <ellipse cx={x} cy={y + 4} rx={150 * scale} ry={20 * scale} fill="#000" opacity={0.55} />
            {glowUnder && <ellipse cx={x} cy={y + 2} rx={190 * scale} ry={26 * scale} fill={glowUnder} opacity={0.22} />}
          </>
        )}
        <g transform={`translate(${x} ${y}) scale(${facing * scale} ${scale})`}>
          <HumanoidRig design={design} poseAt={fn} t={time} prop={prop} rim={rim} expression={expression} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
