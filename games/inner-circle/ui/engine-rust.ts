import { getCountedItems, getRequiredItem } from "hyway/core";
import type { Ball, GameEvent, GameStatus, Vector } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** Gives a flat array's numbers one after another. */
type Next = () => number;

const getVector = (next: Next): Vector => ({ x: next(), y: next() });

const STATUS_WORDS: readonly GameStatus[] = ["ready", "playing", "paused", "lost"];

const getBall = (next: Next): Ball => ({
  id: next(),
  at: getVector(next),
  velocity: getVector(next),
  ticks: next(),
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
  (next) => ({ type: "collect", at: getVector(next), worth: next() }),
  (next) => ({ type: "arrive", ballId: next(), at: getVector(next) }),
  (next) => ({ type: "lose", ballId: next() }),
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

/** Shape of the wasm-bindgen `InnerCircleGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  snapshot(): Float64Array;
  steer(wayX: number, wayY: number): void;
  head_to(placeX: number, placeY: number): void;
  toggle_pause(): void;
  tick(): Float64Array;
  restart(): Float64Array;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot =>
      getFlatValue(game.snapshot(), (next) => ({
        status: getRequiredItem(STATUS_WORDS, next()),
        player: getVector(next),
        target: next() === 0 ? null : getVector(next),
        spot: getVector(next),
        worth: next(),
        balls: getCountedItems(next(), () => getBall(next)),
        collected: next(),
        score: next(),
      })),
    steer: (way) => {
      game.steer(way.x, way.y);
    },
    headTo: (place) => {
      game.head_to(place.x, place.y);
    },
    togglePause: () => {
      game.toggle_pause();
    },
    tick: () => getGameEventList(game.tick()),
    restart: () => getGameEventList(game.restart()),
  };
}
