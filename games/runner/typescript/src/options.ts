import type { Options } from "./types.ts";
import { LARGEST_WAVE_SIZE } from "./waves.ts";

export const DEFAULT_OPTIONS: Required<Options> = {
  baseSpeed: 15,
  maxSpeed: 36,
  speedStep: 1,
  levelDistance: 3000,
  baseSpawnGap: 1400,
  minSpawnGap: 500,
  spawnGapStep: 40,
  maxWaveSize: LARGEST_WAVE_SIZE,
  levelsPerWaveSize: 8,
  actionBufferTicks: 8,
};

/** Fills in defaults and rejects options the game can't run with. */
export function resolveOptions(options: Options): Required<Options> {
  const o = { ...DEFAULT_OPTIONS, ...options };
  if (o.baseSpeed < 1) throw new RangeError("base speed must be at least 1");
  if (o.maxSpeed < o.baseSpeed) throw new RangeError("max speed must be at least the base speed");
  if (o.levelDistance < 1) throw new RangeError("level distance must be at least 1");
  if (o.minSpawnGap > o.baseSpawnGap) {
    throw new RangeError("min spawn gap must be at most the base spawn gap");
  }
  if (o.maxWaveSize < 1 || o.maxWaveSize > LARGEST_WAVE_SIZE) {
    throw new RangeError(`max wave size must be between 1 and ${LARGEST_WAVE_SIZE}`);
  }
  if (o.levelsPerWaveSize < 1) throw new RangeError("levels per wave size must be at least 1");
  return o;
}
