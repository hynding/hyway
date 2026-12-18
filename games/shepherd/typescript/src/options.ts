import { MAX_PEN_SIZE, MAX_ROUNDS, MAX_SPREAD, MIN_PEN_SIZE, MIN_ROUNDS } from "./constants.ts";
import type { Options } from "./types.ts";

export const DEFAULT_OPTIONS: Required<Options> = {
  rounds: 10,
  penSize: 10,
  strayChance: 0.25,
  spread: 0.1,
};

function isWholeBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

/** Fills in defaults and rejects options the game can't run with, in the same order as the Rust checks. */
export function resolveOptions(options: Options): Required<Options> {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  if (!isWholeBetween(resolved.rounds, MIN_ROUNDS, MAX_ROUNDS)) {
    throw new RangeError(`rounds must be between ${MIN_ROUNDS} and ${MAX_ROUNDS}`);
  }
  if (!isWholeBetween(resolved.penSize, MIN_PEN_SIZE, MAX_PEN_SIZE)) {
    throw new RangeError(`pen size must be between ${MIN_PEN_SIZE} and ${MAX_PEN_SIZE}`);
  }
  if (!(resolved.strayChance >= 0 && resolved.strayChance <= 1)) {
    throw new RangeError("stray chance must be between 0 and 1");
  }
  if (!(resolved.spread >= 0 && resolved.spread <= MAX_SPREAD)) {
    throw new RangeError(`spread must be between 0 and ${MAX_SPREAD}`);
  }
  return resolved;
}
