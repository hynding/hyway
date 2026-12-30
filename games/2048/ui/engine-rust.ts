import { getCountedItems, getRequiredItem } from "hyway/core";
import type { GameStatus, GridPoint, Tile } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** Gives a flat array's numbers one after another. */
type Next = () => number;

const getGridPoint = (next: Next): GridPoint => ({ x: next(), y: next() });

const getTile = (next: Next): Tile => ({ id: next(), value: next(), at: getGridPoint(next) });

const STATUS_WORDS: readonly GameStatus[] = ["playing", "won", "lost"];

/** The value `read` makes of a flat array's numbers. */
const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {
  let index = 0;
  return read(() => {
    index += 1;
    return getRequiredItem(flat, index - 1);
  });
};

/** Shape of the wasm-bindgen `Game2048` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  snapshot(): Float64Array;
  apply_move(direction: string): void;
  restart(): void;
  continue_game(): void;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot =>
      getFlatValue(game.snapshot(), (next) => ({
        width: next(),
        height: next(),
        tiles: getCountedItems(next(), () => getTile(next)),
        score: next(),
        best: next(),
        status: getRequiredItem(STATUS_WORDS, next()),
      })),
    move: (direction) => {
      game.apply_move(direction);
    },
    restart: () => {
      game.restart();
    },
    continueGame: () => {
      game.continue_game();
    },
  };
}
