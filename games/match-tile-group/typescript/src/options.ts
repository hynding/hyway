import {
  MAX_BOARD_LENGTH,
  MAX_MATCH_SIZE,
  MAX_TILE_KINDS,
  MIN_BOARD_LENGTH,
  MIN_MATCH_SIZE,
  MIN_TILE_KINDS,
} from "./constants.ts";
import type { Options } from "./types.ts";

export const DEFAULT_OPTIONS: Required<Options> = {
  width: 8,
  height: 8,
  matchSize: MIN_MATCH_SIZE,
  tileKinds: 6,
  sides: ["top"],
  moveLimit: 30,
  boxMatches: false,
  explodingBoxes: false,
  blastRadius: 1,
};

/** The largest blast radius: half the board's longest side. */
export function maxBlastRadius(width: number, height: number): number {
  return Math.floor(Math.max(width, height) / 2);
}

function isBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

/** Fills in defaults and rejects options the game can't run with. */
export function resolveOptions(options: Options): Required<Options> {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  validateBoard(resolved);
  validateRules(resolved);
  return resolved;
}

/** Checks the board's size, tiles and sides, in the same order as the Rust checks. */
function validateBoard(o: Required<Options>): void {
  if (!isBetween(o.width, MIN_BOARD_LENGTH, MAX_BOARD_LENGTH)) {
    throw new RangeError(`width must be between ${MIN_BOARD_LENGTH} and ${MAX_BOARD_LENGTH}`);
  }
  if (!isBetween(o.height, MIN_BOARD_LENGTH, MAX_BOARD_LENGTH)) {
    throw new RangeError(`height must be between ${MIN_BOARD_LENGTH} and ${MAX_BOARD_LENGTH}`);
  }
  if (!isBetween(o.matchSize, MIN_MATCH_SIZE, MAX_MATCH_SIZE)) {
    throw new RangeError(`match size must be between ${MIN_MATCH_SIZE} and ${MAX_MATCH_SIZE}`);
  }
  if (o.matchSize > Math.max(o.width, o.height)) {
    throw new RangeError("match size must fit on the board");
  }
  if (!isBetween(o.tileKinds, MIN_TILE_KINDS, MAX_TILE_KINDS)) {
    throw new RangeError(`tile kinds must be between ${MIN_TILE_KINDS} and ${MAX_TILE_KINDS}`);
  }
  if (o.sides.length === 0) throw new RangeError("sides must name at least one side");
  if (new Set(o.sides).size !== o.sides.length) throw new RangeError("sides must not repeat");
}

/** Checks the move limit and box rules. */
function validateRules(o: Required<Options>): void {
  if (o.moveLimit !== null && o.moveLimit < 1) {
    throw new RangeError("move limit must be at least 1");
  }
  if (o.explodingBoxes && !o.boxMatches) throw new RangeError("exploding boxes need box matches");
  if (!isBetween(o.blastRadius, 1, maxBlastRadius(o.width, o.height))) {
    throw new RangeError("blast radius must be between 1 and half the longest side");
  }
}
