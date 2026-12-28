import { getRequiredItem } from "hyway/core";
import type {
  Drop,
  Explosion,
  GameEvent,
  GameStatus,
  GridPoint,
  OverReason,
  Side,
  TilePair,
  WaitingTile,
} from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** Gives a flat array's numbers one after another. */
type Next = () => number;

const getGridPoint = (next: Next): GridPoint => ({ x: next(), y: next() });

const getTilePair = (next: Next): TilePair => ({
  one: getGridPoint(next),
  other: getGridPoint(next),
});

const getExplosion = (next: Next): Explosion => ({ cell: getGridPoint(next), ring: next() });

const getDrop = (next: Next): Drop => ({
  from: getGridPoint(next),
  to: getGridPoint(next),
  tile: next(),
  isNew: next() === 1,
});

const OVER_REASON_WORDS: readonly OverReason[] = ["movesSpent", "stuck"];

const SIDE_WORDS: readonly Side[] = ["top", "bottom", "left", "right"];

const getWaitingTile = (next: Next): WaitingTile => ({
  side: getRequiredItem(SIDE_WORDS, next()),
  cell: getGridPoint(next),
  tile: next(),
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
  (next) => ({ type: "swap", pair: getTilePair(next) }),
  (next) => ({ type: "reject", pair: getTilePair(next) }),
  (next) => ({
    type: "clear",
    cells: Array.from({ length: next() }, () => getGridPoint(next)),
    exploded: Array.from({ length: next() }, () => getExplosion(next)),
    chain: next(),
    points: next(),
  }),
  (next) => ({
    type: "drop",
    drops: Array.from({ length: next() }, () => getDrop(next)),
    incoming: Array.from({ length: next() }, () => next()),
  }),
  (next) => ({ type: "over", reason: getRequiredItem(OVER_REASON_WORDS, next()) }),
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

/** Shape of the wasm-bindgen `MatchTileGroupGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  width(): number;
  height(): number;
  tile_kinds(): number;
  tiles(): Float64Array;
  cell_sides(): Float64Array;
  incoming(): Float64Array;
  score(): number;
  moves_left(): number | undefined;
  status(): string;
  over_reason(): string | undefined;
  swap(pairOneX: number, pairOneY: number, pairOtherX: number, pairOtherY: number): Float64Array;
  restart(): void;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot => ({
      width: game.width(),
      height: game.height(),
      tileKinds: game.tile_kinds(),
      tiles: getFlatValue(game.tiles(), (next) =>
        Array.from({ length: next() }, () => Array.from({ length: next() }, () => next())),
      ),
      cellSides: getFlatValue(game.cell_sides(), (next) =>
        Array.from({ length: next() }, () =>
          Array.from({ length: next() }, () => getRequiredItem(SIDE_WORDS, next())),
        ),
      ),
      incoming: getFlatValue(game.incoming(), (next) =>
        Array.from({ length: next() }, () => getWaitingTile(next)),
      ),
      score: game.score(),
      movesLeft: game.moves_left() ?? null,
      status: game.status() as GameStatus,
      overReason: (game.over_reason() as OverReason | undefined) ?? null,
    }),
    swap: (pair) => getGameEventList(game.swap(pair.one.x, pair.one.y, pair.other.x, pair.other.y)),
    restart: () => {
      game.restart();
    },
  };
}
