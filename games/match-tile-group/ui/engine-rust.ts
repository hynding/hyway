import { getRequiredItem } from "hyway/core";
import type { Engine, GameEvent, GameStatus, OverReason, Side, Snapshot } from "./engine.ts";

/** Shape of the wasm-bindgen `MatchTileGroupGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  width(): number;
  height(): number;
  tile_kinds(): number;
  tiles(): Uint8Array;
  incoming(): Uint8Array;
  lane_sides(): string;
  lane_lines(): Uint32Array;
  cell_sides(): string;
  score(): number;
  moves_left(): number | undefined;
  status(): string;
  over_reason(): string;
  swap(fromX: number, fromY: number, toX: number, toY: number): string;
  restart(options: string): void;
}

function toSnapshot(game: RustGame): Snapshot {
  const laneSides = game.lane_sides().split(",") as Side[];
  const laneLines = game.lane_lines();
  return {
    width: game.width(),
    height: game.height(),
    tileKinds: game.tile_kinds(),
    tiles: [...game.tiles()],
    cellSides: game.cell_sides().split(",") as Side[],
    incoming: [...game.incoming()].map((tile, i) => ({
      side: getRequiredItem(laneSides, i),
      line: getRequiredItem(laneLines, i),
      tile,
    })),
    score: game.score(),
    movesLeft: game.moves_left() ?? null,
    status: game.status() as GameStatus,
    overReason: game.over_reason() === "" ? null : (game.over_reason() as OverReason),
  };
}

/** `toQuery` writes options as the query string the wasm game reads. */
export function createRustEngine(
  game: RustGame,
  toQuery: (options: Parameters<Engine["restart"]>[0]) => string,
): Engine {
  let snapshot = toSnapshot(game);
  return {
    snapshot: () => snapshot,
    swap(from, to) {
      const events = JSON.parse(game.swap(from.x, from.y, to.x, to.y)) as GameEvent[];
      snapshot = toSnapshot(game);
      return events;
    },
    restart(options) {
      game.restart(toQuery(options));
      snapshot = toSnapshot(game);
    },
  };
}
