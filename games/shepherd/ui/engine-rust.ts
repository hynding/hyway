import { getRequiredItem } from "hyway/core";
import type { Engine, GameEvent, GameStatus, PennedCritter, Snapshot } from "./engine.ts";

/** Numbers per penned critter in `RustGame.pens()`: the pen, then size, hue and spots. */
const PENNED_STRIDE = 4;

/** Shape of the wasm-bindgen `ShepherdGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  /** Flat `[pen, size, hue, spots, ...]`; pen is 0 for left, 1 for right. */
  pens(): Float64Array;
  critter(): Float64Array;
  round(): number;
  rounds(): number;
  player_score(): number;
  shepherd_score(): number;
  status(): string;
  sort(choice: string): string;
  restart(): void;
}

function toPens(flat: Float64Array): PennedCritter[] {
  const pens: PennedCritter[] = [];
  for (let start = 0; start < flat.length; start += PENNED_STRIDE) {
    pens.push({
      pen: getRequiredItem(flat, start) === 0 ? "left" : "right",
      features: [...flat.slice(start + 1, start + PENNED_STRIDE)],
    });
  }
  return pens;
}

function toSnapshot(game: RustGame): Snapshot {
  return {
    pens: toPens(game.pens()),
    critter: [...game.critter()],
    round: game.round(),
    rounds: game.rounds(),
    playerScore: game.player_score(),
    shepherdScore: game.shepherd_score(),
    status: game.status() as GameStatus,
  };
}

/** Wraps the WebAssembly game as an Engine. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: () => toSnapshot(game),
    sort: (choice) => JSON.parse(game.sort(choice)) as GameEvent[],
    restart() {
      game.restart();
    },
  };
}
