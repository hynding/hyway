import type { Engine, GameEvent, Item, Pour, Snapshot, Status } from "./engine.ts";

/** Shape of the wasm-bindgen `QueueSort` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  queue_size(): number;
  queue_count(): number;
  /** Queue by queue, bottom first; 255 is an empty slot. */
  slots(): Uint8Array;
  selected(): number | undefined;
  moves(): number;
  status(): string;
  /** Each returns the events as JSON. */
  select_queue(queue: number): string;
  pour(from: number, to: number): string;
  undo(): string;
  restart(): void;
  new_game(queueSize: number, kinds: number, emptyQueues: number): void;
  /** Flat `[from, to, ...]`. */
  solve(): Uint32Array | undefined;
}

const EMPTY_SLOT = 255;

function readQueues(game: RustGame): Item[][] {
  const size = game.queue_size();
  const slots = game.slots();
  return Array.from({ length: game.queue_count() }, (_, queue) =>
    Array.from(slots.subarray(queue * size, (queue + 1) * size)).filter(
      (slot) => slot !== EMPTY_SLOT,
    ),
  );
}

function readPours(flat: Uint32Array): Pour[] {
  return Array.from({ length: flat.length / 2 }, (_, index) => ({
    from: flat[index * 2] ?? 0,
    to: flat[index * 2 + 1] ?? 0,
  }));
}

// The JSON comes from `wasm.rs`, which writes the same shapes as the TypeScript `GameEvent`s.
const parseEvents = (json: string): GameEvent[] => JSON.parse(json) as GameEvent[];

export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot => ({
      queueSize: game.queue_size(),
      queues: readQueues(game),
      selected: game.selected() ?? null,
      moves: game.moves(),
      status: game.status() as Status,
    }),
    selectQueue: (queue) => parseEvents(game.select_queue(queue)),
    pour: (from, to) => parseEvents(game.pour(from, to)),
    undo: () => parseEvents(game.undo()),
    restart: () => {
      game.restart();
    },
    newGame: (settings) => {
      game.new_game(settings.queueSize, settings.kinds, settings.emptyQueues);
    },
    solve: () => {
      const flat = game.solve();
      return flat === undefined ? null : readPours(flat);
    },
  };
}
