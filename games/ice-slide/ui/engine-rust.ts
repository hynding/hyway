import { getCountedItems, getRequiredItem } from "hyway/core";
import type { Direction, GameStatus, GridPoint } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** Gives a flat array's numbers one after another. */
type Next = () => number;

const getGridPoint = (next: Next): GridPoint => ({ x: next(), y: next() });

const STATUS_WORDS: readonly GameStatus[] = ["playing", "won"];

/** The value `read` makes of a flat array's numbers. */
const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {
  let index = 0;
  return read(() => {
    index += 1;
    return getRequiredItem(flat, index - 1);
  });
};

/** Shape of the wasm-bindgen `IceSlideGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  snapshot(): Float64Array;
  slide(direction: string): void;
  restart(): void;
  new_level(): void;
  hint(): string | undefined;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot =>
      getFlatValue(game.snapshot(), (next) => ({
        width: next(),
        height: next(),
        rocks: getCountedItems(next(), () => getGridPoint(next)),
        gems: getCountedItems(next(), () => getGridPoint(next)),
        piece: getGridPoint(next),
        moves: next(),
        par: next() === 0 ? null : next(),
        status: getRequiredItem(STATUS_WORDS, next()),
      })),
    slide: (direction) => {
      game.slide(direction);
    },
    restart: () => {
      game.restart();
    },
    newLevel: () => {
      game.new_level();
    },
    hint: () => (game.hint() as Direction | undefined) ?? null,
  };
}
