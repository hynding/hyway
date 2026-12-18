import type { Direction, Engine, GridPoint, Snapshot, Status } from "./engine.ts";

/** Shape of the wasm-bindgen `IceSlide` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  width(): number;
  height(): number;
  /** Flat `[x, y, ...]`. */
  rocks(): Int32Array;
  /** Flat `[x, y, ...]`. */
  gems(): Int32Array;
  /** `[x, y]`. */
  piece(): Int32Array;
  moves(): number;
  par(): number | undefined;
  status(): string;
  slide(direction: string): boolean;
  hint(): string | undefined;
  restart(): void;
  new_level(): void;
}

/** Each point is `x, y` in the flat arrays of `RustGame`. */
const POINT_FIELD_COUNT = 2;

function toPoints(flat: Int32Array): GridPoint[] {
  const points: GridPoint[] = [];
  for (let i = 0; i < flat.length; i += POINT_FIELD_COUNT) {
    const [x = 0, y = 0] = flat.subarray(i, i + POINT_FIELD_COUNT);
    points.push({ x, y });
  }
  return points;
}

export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot(): Snapshot {
      const [piece = { x: 0, y: 0 }] = toPoints(game.piece());
      return {
        width: game.width(),
        height: game.height(),
        rocks: toPoints(game.rocks()),
        gems: toPoints(game.gems()),
        piece,
        moves: game.moves(),
        par: game.par() ?? null,
        status: game.status() as Status,
      };
    },
    slide: (direction) => game.slide(direction),
    hint: () => (game.hint() as Direction | undefined) ?? null,
    restart: () => {
      game.restart();
    },
    newLevel: () => {
      game.new_level();
    },
  };
}
