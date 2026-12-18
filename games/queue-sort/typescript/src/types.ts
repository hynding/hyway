/** Returns a value in [0, 1). */
export type Rng = () => number;

/** An item is its kind: 0 up to `kinds - 1`. */
export type Item = number;

/** The items in one queue, bottom first: the last item is the top. */
export type Queue = readonly Item[];

/** "stuck" means no pour is possible and the queues are not sorted; undo still works. */
export type Status = "playing" | "solved" | "stuck";

export interface Options {
  /** Items one queue holds, 2 to 8. */
  queueSize?: number;
  /** Kinds of item, 2 to 12; each fills one queue. */
  kinds?: number;
  /** Queues that start empty, 1 to 4. */
  emptyQueues?: number;
}

/** A pour asked for: the top run of one queue onto another. Queues count from 0. */
export interface Pour {
  from: number;
  to: number;
}

/** A pour that happened: `count` items of kind `item` moved. */
export interface Poured extends Pour {
  item: Item;
  count: number;
}

export interface GameState {
  queueSize: number;
  queues: readonly Queue[];
  /** The queues as dealt, for restart. */
  start: readonly Queue[];
  /** Every pour since the start, oldest first, for undo. */
  history: readonly Poured[];
  /** The queue whose top run is picked up, if any. */
  selected: number | null;
  moves: number;
  status: Status;
}

export type GameEvent =
  /** `count` is the length of the top run that would pour. */
  | { type: "select"; queue: number; count: number }
  | { type: "deselect"; queue: number }
  | ({ type: "pour" } & Poured)
  | ({ type: "reject" } & Pour)
  /** The pour that was taken back, as it was poured. */
  | ({ type: "undo" } & Poured)
  /** A queue is full of one kind. */
  | { type: "fill"; queue: number; item: Item }
  | { type: "solve" }
  | { type: "stuck" };

export interface TurnResult {
  state: GameState;
  events: GameEvent[];
}
