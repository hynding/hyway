import type { Engine, Snapshot, Status } from "./engine.ts";

/** Shape of the wasm-bindgen `Game2048` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  size(): number;
  /** Flat `[id, value, row, col, ...]`. */
  tiles(): Uint32Array;
  score(): number;
  best(): number;
  status(): string;
  move(direction: string): boolean;
  restart(): void;
  keep_playing(): void;
}

export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot(): Snapshot {
      const flat = game.tiles();
      const tiles = [];
      for (let i = 0; i < flat.length; i += 4) {
        tiles.push({ id: flat[i], value: flat[i + 1], row: flat[i + 2], col: flat[i + 3] });
      }
      return {
        size: game.size(),
        tiles,
        score: game.score(),
        best: game.best(),
        status: game.status() as Status,
      };
    },
    move: (direction) => game.move(direction),
    restart: () => {
      game.restart();
    },
    keepPlaying: () => {
      game.keep_playing();
    },
  };
}
