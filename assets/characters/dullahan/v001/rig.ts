// Rig entry point for Dullahan: proportions, solver and socket map. The shared solvers live in engine/studio/.
export { proportions, solve, sockets } from './character';
export { HEARSE_TOLL as WEAPON } from './weapon';
export { solveQuadruped, QD, GAIT } from '../../../../engine/studio/quadruped'; // mounted rig: spectral warhorse
