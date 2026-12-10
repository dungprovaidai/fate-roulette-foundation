// Giant-creature scaling: real-world height -> screen scale, time dilation, mass lag, aerial perspective and
// deterministic impact tremor. Lets a 24 m Kraken, a 3 m Boogeyman and a 0.3 m toy share one composition.
import { clamp, hash, lerp } from '../../../core/math';

export interface ScaleProfile { heightM: number; unitsHeight: number }
export type ScaleClass = 'miniature' | 'human' | 'giant' | 'colossal';

export const scaleClass = (m: number): ScaleClass => (m < 0.8 ? 'miniature' : m < 4 ? 'human' : m < 12 ? 'giant' : 'colossal');
/** local-px -> host-px multiplier so the character is exactly heightM tall at `pxPerMeter` */
export const worldScale = (p: ScaleProfile, pxPerMeter: number) => (p.heightM * pxPerMeter) / p.unitsHeight;
/** multiplier that makes any character exactly `targetPx` tall (normalised framing) */
export const fitScale = (p: ScaleProfile, targetPx: number) => targetPx / p.unitsHeight;

/** Large bodies move slower (square-root scaling law); miniatures move faster and twitchier. */
export const giantTime = (heightM: number) => clamp(Math.pow(heightM / 1.8, -0.35), 0.45, 1.9);
/** frames of secondary-motion lag for appendages (heavier = longer) */
export const massLag = (heightM: number) => clamp(2 + Math.log2(Math.max(0.3, heightM / 0.5)) * 1.1, 1.5, 9);
/** aerial perspective: 0 near .. 1 hazy, for giants seen from afar */
export const hazeFor = (heightM: number, pxPerMeter: number) => clamp((heightM * pxPerMeter) / 1600, 0, 1) * 0.35;

/** Deterministic camera / ground tremor following an impact at `contactFrame` (suggestion data for hosts). */
export function impactTremor(frame: number, contactFrame: number, magnitude: number, decay = 18) {
  const t = frame - contactFrame;
  if (t < 0 || t > decay * 2.5) return { x: 0, y: 0, amp: 0 };
  const amp = magnitude * Math.exp(-t / decay);
  return { x: (hash(frame * 3 + 1) - 0.5) * 2 * amp, y: (hash(frame * 5 + 2) - 0.5) * 2 * amp * 0.8 + Math.sin(t * 1.6) * amp * 0.5, amp };
}
/** squash-and-settle on landing/impact for heavy bodies */
export const weightSettle = (frame: number, contactFrame: number, mag = 1) => {
  const t = frame - contactFrame;
  if (t < 0) return 0;
  return Math.exp(-t / 9) * Math.sin(t * 0.55) * mag;
};
export const blendScaleHint = (a: number, b: number, t: number) => lerp(a, b, t);
