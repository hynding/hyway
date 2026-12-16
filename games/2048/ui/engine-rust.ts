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

/** Each tile is `id, value, row, col` in `RustGame.tiles()`. */
const TILE_FIELD_COUNT = 4;

export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot(): Snapshot {
      const flat = game.tiles();
      const tiles = [];
      for (let i = 0; i < flat.length; i += TILE_FIELD_COUNT) {
        const [id = 0, value = 0, row = 0, col = 0] = flat.subarray(i, i + TILE_FIELD_COUNT);
        tiles.push({ id, value, row, col });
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
