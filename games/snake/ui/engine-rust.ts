import { getRequiredItems } from "hyway/core";
import type { Direction, GameStatus, Point } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** The grid points a flat `[x, y, ...]` array holds. */
const getPointList = (flat: Int32Array): Point[] =>
  Array.from({ length: flat.length / 2 }, (_, index) => {
    const [x, y] = getRequiredItems(flat, index * 2, 2);
    return { x, y };
  });

/** Shape of the wasm-bindgen `SnakeGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  width(): number;
  height(): number;
  snake(): Int32Array;
  food(): Int32Array;
  direction(): string;
  score(): number;
  status(): string;
  interval_ms(): number;
  set_direction(turn: string): boolean;
  toggle_pause(): void;
  tick(): void;
  restart(): void;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot => ({
      width: game.width(),
      height: game.height(),
      snake: getPointList(game.snake()),
      food: getPointList(game.food())[0] ?? null,
      direction: game.direction() as Direction,
      score: game.score(),
      status: game.status() as GameStatus,
      intervalMs: game.interval_ms(),
    }),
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
