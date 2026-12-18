/**
 * Shepherd: sort each critter that wanders up into the left pen, the right pen, or away as a
 * stray, against a shepherd who learns the herds with a random forest and spots strays with an
 * isolation forest. Turn-based, pure and UI-agnostic: `sort` returns the new state and the events
 * to animate.
 */

export * from "./constants.ts";
export type * from "./types.ts";
export { distance } from "./critters.ts";
export { fromPens, newGame, sort } from "./game.ts";
export { DEFAULT_OPTIONS } from "./options.ts";
export { shepherdGuess } from "./shepherd.ts";
