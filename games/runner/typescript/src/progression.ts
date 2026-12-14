import { getRampedNumber } from "hyway/core";
import type { GameState } from "./types.ts";

/** Difficulty level: one per `levelDistance` travelled. */
export function level(state: GameState): number {
  return Math.floor(state.distance / state.options.levelDistance);
}

/** World units scrolled per tick; rises each level up to `maxSpeed`. */
export function speed(state: GameState): number {
  const o = state.options;
  return getRampedNumber(o.baseSpeed, o.maxSpeed, o.speedStep, level(state));
}

/** Distance between waves; shrinks each level down to `minSpawnGap`. */
export function spawnGap(state: GameState): number {
  const o = state.options;
  return getRampedNumber(o.baseSpawnGap, o.minSpawnGap, -o.spawnGapStep, level(state));
}

/** Most obstacles in the next wave; grows every `levelsPerWaveSize` levels up to `maxWaveSize`. */
export function waveSize(state: GameState): number {
  const o = state.options;
  return getRampedNumber(1, o.maxWaveSize, 1, Math.floor(level(state) / o.levelsPerWaveSize));
}
