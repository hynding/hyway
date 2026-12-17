/**
 * Infinite runner in a wide 2.4:1 view. Jump hurdles, slide under beams, shoot drones and kick the
 * brutes chasing from behind, as speed and waves of obstacles build up to configurable caps.
 * Tick-based, pure and UI-agnostic: the host calls `tick` 60 times a second, sends actions with
 * `act`, and renders the returned state.
 */

export * from "./constants.ts";
export type * from "./types.ts";
export { act, newGame, start, tick, togglePause } from "./game.ts";
export { OBSTACLE_SPECS, obstacleRect } from "./obstacles.ts";
export type { ObstacleSpec } from "./obstacles.ts";
export { DEFAULT_OPTIONS } from "./options.ts";
export { playerRect } from "./player.ts";
export { level, spawnGap, speed, waveSize } from "./progression.ts";
export { WAVE_PATTERNS } from "./waves.ts";
export type { WaveEntry } from "./waves.ts";
