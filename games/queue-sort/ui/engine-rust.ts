import { getRequiredItem } from "hyway/core";
import type { GameEvent, GameStatus, ListMove } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** Gives a flat array's numbers one after another. */
type Next = () => number;

const getListMove = (next: Next): ListMove => ({ from: next(), to: next(), count: next() });

/** The value `read` makes of a flat array's numbers. */
const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {
  let index = 0;
  return read(() => {
    index += 1;
    return getRequiredItem(flat, index - 1);
  });
};

/** Reads what each event carries, in the order the game lists its events. */
const EVENT_READERS: readonly ((next: Next) => GameEvent)[] = [
  (next) => ({ type: "select", queue: next(), count: next() }),
  (next) => ({ type: "deselect", queue: next() }),
  (next) => ({ type: "pour", from: next(), to: next(), count: next() }),
  (next) => ({ type: "reject", from: next(), to: next() }),
  (next) => ({ type: "undo", from: next(), to: next(), count: next() }),
  (next) => ({ type: "fill", queue: next() }),
  () => ({ type: "solve" }),
  () => ({ type: "stuck" }),
];

/** The events a flat array holds: each one's place in the list above, then what it carries. */
const getGameEventList = (flat: Float64Array): GameEvent[] => {
  let index = 0;
  const next: Next = () => {
    index += 1;
    return getRequiredItem(flat, index - 1);
  };
  const events: GameEvent[] = [];
  while (index < flat.length) events.push(getRequiredItem(EVENT_READERS, next())(next));
  return events;
};

/** Shape of the wasm-bindgen `QueueSortGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  queue_size(): number;
  queues(): Float64Array;
  selected(): number | undefined;
  moves(): number;
  status(): string;
  select_queue(queue: number): Float64Array;
  pour(from: number, to: number): Float64Array;
  undo(): Float64Array;
  restart(): void;
  solution(): Float64Array;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot => ({
      queueSize: game.queue_size(),
      queues: getFlatValue(game.queues(), (next) =>
        Array.from({ length: next() }, () => Array.from({ length: next() }, () => next())),
      ),
      selected: game.selected() ?? null,
      moves: game.moves(),
      status: game.status() as GameStatus,
    }),
    selectQueue: (queue) => getGameEventList(game.select_queue(queue)),
    pour: (from, to) => getGameEventList(game.pour(from, to)),
    undo: () => getGameEventList(game.undo()),
    restart: () => {
      game.restart();
    },
    solution: () =>
      getFlatValue(game.solution(), (next) =>
        next() === 0 ? null : Array.from({ length: next() }, () => getListMove(next)),
      ),
  };
}
