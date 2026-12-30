import type { GameEvent, GameStatus, ListMove } from "../typescript/src/index.ts";

/** What a renderer reads from a game, whichever language runs it. */
export interface Snapshot {
  /** Items one queue holds. */
  queueSize: number;
  /** The items in each queue, bottom first. An item is its kind, from 1 up. */
  queues: readonly number[][];
  /** The queue whose top run is picked up, if any. */
  selected: number | null;
  moves: number;
  status: GameStatus;
}

/** What a renderer drives: implemented over the TypeScript game and over the Rust one. */
export interface Engine {
  snapshot(): Snapshot;
  /**
   * With nothing selected, selects a queue that can pour (not empty or complete). Selecting it
   * again deselects it; selecting another queue pours the selected one into it.
   */
  selectQueue(queue: number): GameEvent[];
  /**
   * Pours the whole top run of `from` onto `to`. It must fit, onto an empty queue or matching
   * items, and a complete queue can't pour; any other pour is rejected and changes only the
   * selection.
   */
  pour(from: number, to: number): GameEvent[];
  /** Takes back the last pour and clears the selection; with no pours, only clears the selection. */
  undo(): GameEvent[];
  /** Goes back to the queues as dealt, with no moves. */
  restart(): void;
  /**
   * Pours that sort the queues from here, or nothing when the solver finds none. Not always the
   * fewest.
   */
  solution(): ListMove[] | null;
}
