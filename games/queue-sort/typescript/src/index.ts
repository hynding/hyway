/**
 * Queue sort: pour the top run of one queue onto another until every queue holds one kind. A run
 * pours whole, onto an empty queue or matching items. Turn-based, pure and UI-agnostic: each move
 * returns the new state and the events to animate, and a solver finds pours that finish the game.
 */

export * from "./constants.ts";
export type * from "./types.ts";
export {
  canPour,
  fromQueues,
  isQueueComplete,
  newGame,
  pour,
  restart,
  selectQueue,
  solve,
  undo,
} from "./game.ts";
export { DEFAULT_OPTIONS } from "./options.ts";
