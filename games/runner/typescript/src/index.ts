/**
 * Infinite runner game logic. Tick-based, pure and UI-agnostic: the host calls `tick`
 * 60 times a second, sends player actions with `act`, and renders the returned state.
 */

export * from "./constants.ts";
export * from "./types.ts";
export { act, newGame, start, tick, togglePause } from "./game.ts";
export { OBSTACLE_SPECS, obstacleRect } from "./obstacles.ts";
export type { ObstacleSpec } from "./obstacles.ts";
export { DEFAULT_OPTIONS } from "./options.ts";
export { playerRect } from "./player.ts";
export { level, spawnGap, speed, waveSize } from "./progression.ts";
export { WAVE_PATTERNS } from "./waves.ts";
export type { WaveEntry } from "./waves.ts";
