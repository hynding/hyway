import { getRequiredItem, getRequiredItems } from "hyway/core";
import type { Direction, GameStatus, GridPoint } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** The grid points a flat `[x, y, ...]` array holds. */
const getGridPointList = (flat: Int32Array): GridPoint[] =>
  Array.from({ length: flat.length / 2 }, (_, index) => {
    const [x, y] = getRequiredItems(flat, index * 2, 2);
    return { x, y };
  });

/** Shape of the wasm-bindgen `IceSlideGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  width(): number;
  height(): number;
  rocks(): Int32Array;
  gems(): Int32Array;
  piece(): Int32Array;
  moves(): number;
  par(): number | undefined;
  status(): string;
  slide(direction: string): void;
  restart(): void;
  new_level(): void;
  hint(): string | undefined;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot => ({
      width: game.width(),
      height: game.height(),
      rocks: getGridPointList(game.rocks()),
      gems: getGridPointList(game.gems()),
      piece: getRequiredItem(getGridPointList(game.piece()), 0),
      moves: game.moves(),
      par: game.par() ?? null,
      status: game.status() as GameStatus,
    }),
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
