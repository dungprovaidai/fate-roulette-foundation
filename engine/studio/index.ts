// Fate Roulette — Character Asset Studio public API (backward-compatible addition; does not modify engine/rig or engine/motion).
export * from './character';
export { renderPortrait, renderDesignSheet, PORTRAIT_SIZE } from './sheets';
export { setCanvasFactory } from './paint';
export { warpClock, warpRate, timeBubble, clockDial, gear } from './timewarp';
export { mirrorClone, mirrorCage, fragment, pane } from './reflect';
export { solveQuadruped, GAIT } from './quadruped';
export { crystal, shardBetween } from './crystal';
