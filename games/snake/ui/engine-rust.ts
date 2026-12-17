import { getRequiredItems } from "hyway/core";
import type { Point } from "../typescript/src/index.ts";
import type { Direction, Engine, Snapshot, Status } from "./engine.ts";

/** The point stored as `[x, y]` at `index` of a flat array. */
const pointAt = (flat: Int32Array, index: number): Point => {
  const [x, y] = getRequiredItems(flat, index, 2);
  return { x, y };
};

/** Shape of the wasm-bindgen `SnakeGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  width(): number;
  height(): number;
  /** Flat `[x, y, ...]`, head first. */
  snake(): Int32Array;
  /** `[x, y]`, or empty when there is no food. */
  food(): Int32Array;
  direction(): string;
  score(): number;
  status(): string;
  interval_ms(): number;
  set_direction(direction: string): boolean;
  toggle_pause(): void;
  tick(): void;
  restart(): void;
}

export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot(): Snapshot {
      const flat = game.snake();
      const snake = [];
      for (let i = 0; i < flat.length; i += 2) snake.push(pointAt(flat, i));
      const food = game.food();
      return {
        width: game.width(),
        height: game.height(),
        snake,
        food: food.length > 0 ? pointAt(food, 0) : null,
        direction: game.direction() as Direction,
        score: game.score(),
        status: game.status() as Status,
        intervalMs: game.interval_ms(),
      };
    },
    setDirection: (direction) => game.set_direction(direction),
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
