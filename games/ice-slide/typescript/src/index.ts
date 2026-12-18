/**
 * Ice slide: slide a piece across the ice until a rock or the edge stops it, and collect every gem
 * in as few slides as you can. Levels are generated from a seed and always solvable; the solver
 * gives each level its par. Pure and UI-agnostic: `slide` returns the new state and the events to
 * animate.
 */

export * from "./constants.ts";
export type * from "./types.ts";
export { fromGrid, newGame, restart, slide, toGrid } from "./game.ts";
export { DEFAULT_OPTIONS } from "./options.ts";
export { solve } from "./solving.ts";
