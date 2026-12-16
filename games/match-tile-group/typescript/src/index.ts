/**
 * Match tile group: swap neighbouring tiles to line up a group of one kind (3 by default, up to 6).
 * Cleared tiles are refilled from one or more sides of the board, and each side's next tiles wait
 * just outside it. Turn-based, pure and UI-agnostic: `swap` returns the new state and the events to
 * animate.
 */

export * from "./constants.ts";
export type * from "./types.ts";
export { canSwap, cellSide, fromGrid, lanes, matchedCells, newGame, swap, toGrid } from "./game.ts";
export { lanePoint } from "./lanes.ts";
export { boxSize } from "./matching.ts";
export { DEFAULT_OPTIONS, maxBlastRadius } from "./options.ts";
