import { getCountedItems, getRequiredItem } from "hyway/core";
import type { Direction, GameStatus, Point } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** Gives a flat array's numbers one after another. */
type Next = () => number;

const getPoint = (next: Next): Point => ({ x: next(), y: next() });

const DIRECTION_WORDS: readonly Direction[] = ["up", "down", "left", "right"];

const STATUS_WORDS: readonly GameStatus[] = ["ready", "playing", "paused", "won", "lost"];

/** The value `read` makes of a flat array's numbers. */
const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {
  let index = 0;
  return read(() => {
    index += 1;
    return getRequiredItem(flat, index - 1);
  });
};

/** Shape of the wasm-bindgen `SnakeGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  snapshot(): Float64Array;
  set_direction(turn: string): boolean;
  toggle_pause(): void;
  tick(): void;
  restart(): void;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot =>
      getFlatValue(game.snapshot(), (next) => ({
        width: next(),
        height: next(),
        snake: getCountedItems(next(), () => getPoint(next)),
        food: next() === 0 ? null : getPoint(next),
        direction: getRequiredItem(DIRECTION_WORDS, next()),
        score: next(),
        status: getRequiredItem(STATUS_WORDS, next()),
        intervalMs: next(),
      })),
    setDirection: (turn) => game.set_direction(turn),
    togglePause: () => {
      game.toggle_pause();
    },
    tick: () => {
      game.tick();
    },
    restart: () => {
      game.restart();
    },
  };
}
