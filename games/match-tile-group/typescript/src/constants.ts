import type { Side } from "./types.ts";

/** Every side, in the order that breaks ties between equally near sides. */
export const SIDES: readonly Side[] = ["top", "bottom", "left", "right"];

export const MIN_BOARD_LENGTH = 3;
export const MAX_BOARD_LENGTH = 16;
export const MIN_MATCH_SIZE = 3;
export const MAX_MATCH_SIZE = 6;
export const MIN_TILE_KINDS = 3;
export const MAX_TILE_KINDS = 8;

/** Points per cleared tile, times the chain. */
export const POINTS_PER_TILE = 10;

/** Boards dealt before a new game gives up looking for one with a possible swap and starts over. */
export const MAX_DEAL_ATTEMPTS = 1000;
