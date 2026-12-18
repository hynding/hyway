import { MAX_BOARD_LENGTH, MAX_GEMS, MIN_BOARD_LENGTH, MIN_GEMS } from "./constants.ts";
import type { Options } from "./types.ts";

export const DEFAULT_OPTIONS: Required<Options> = { width: 8, height: 8, rocks: 10, gems: 5 };

function isBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

/** Fills in defaults and rejects options the game can't run with, in the same order as Rust. */
export function resolveOptions(options: Options): Required<Options> {
  const o = { ...DEFAULT_OPTIONS, ...options };
  if (!isBetween(o.width, MIN_BOARD_LENGTH, MAX_BOARD_LENGTH)) {
    throw new RangeError(`width must be between ${MIN_BOARD_LENGTH} and ${MAX_BOARD_LENGTH}`);
  }
  if (!isBetween(o.height, MIN_BOARD_LENGTH, MAX_BOARD_LENGTH)) {
    throw new RangeError(`height must be between ${MIN_BOARD_LENGTH} and ${MAX_BOARD_LENGTH}`);
  }
  if (!isBetween(o.gems, MIN_GEMS, MAX_GEMS)) {
    throw new RangeError(`gems must be between ${MIN_GEMS} and ${MAX_GEMS}`);
  }
  if (!isBetween(o.rocks, 0, Math.floor((o.width * o.height) / 2))) {
    throw new RangeError("rocks must be at most half of the board");
  }
  return o;
}
