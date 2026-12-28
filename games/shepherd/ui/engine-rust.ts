import { getRequiredItem } from "hyway/core";
import type { Critter, GameEvent, GameStatus, Kind } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** Gives a flat array's numbers one after another. */
type Next = () => number;

const KIND_WORDS: readonly Kind[] = ["left", "right", "stray"];

const STATUS_WORDS: readonly GameStatus[] = ["playing", "won", "lost", "tied"];

const getCritter = (next: Next): Critter => ({
  look: Array.from({ length: next() }, () => next()),
  kind: getRequiredItem(KIND_WORDS, next()),
});

/** The value `read` makes of a flat array's numbers. */
const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {
  let index = 0;
  return read(() => {
    index += 1;
    return getRequiredItem(flat, index - 1);
  });
};

/** Reads what each event carries, in the order the game lists its events. */
const EVENT_READERS: readonly ((next: Next) => GameEvent)[] = [
  (next) => ({
    type: "sorted",
    choice: getRequiredItem(KIND_WORDS, next()),
    shepherdChoice: getRequiredItem(KIND_WORDS, next()),
    kind: getRequiredItem(KIND_WORDS, next()),
    anomalyScore: next(),
  }),
  (next) => ({ type: "penned", pen: getRequiredItem(KIND_WORDS, next()) }),
  (next) => ({ type: "over", status: getRequiredItem(STATUS_WORDS, next()) }),
];

/** The events a flat array holds: each one's place in the list above, then what it carries. */
const getGameEventList = (flat: Float64Array): GameEvent[] => {
  let index = 0;
  const next: Next = () => {
    index += 1;
    return getRequiredItem(flat, index - 1);
  };
  const events: GameEvent[] = [];
  while (index < flat.length) events.push(getRequiredItem(EVENT_READERS, next())(next));
  return events;
};

/** Shape of the wasm-bindgen `ShepherdGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  pens(): Float64Array;
  critter(): Float64Array;
  round(): number;
  rounds(): number;
  player_score(): number;
  shepherd_score(): number;
  status(): string;
  sort(choice: string): Float64Array;
  restart(): void;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot => ({
      pens: getFlatValue(game.pens(), (next) =>
        Array.from({ length: next() }, () => getCritter(next)),
      ),
      critter: getFlatValue(game.critter(), (next) => getCritter(next)),
      round: game.round(),
      rounds: game.rounds(),
      playerScore: game.player_score(),
      shepherdScore: game.shepherd_score(),
      status: game.status() as GameStatus,
    }),
    sort: (choice) => getGameEventList(game.sort(choice)),
    restart: () => {
      game.restart();
    },
  };
}
