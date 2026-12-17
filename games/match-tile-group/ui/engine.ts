import type {
  GameEvent,
  GameStatus,
  GridPoint,
  Options,
  OverReason,
  Side,
  Tile,
} from "../typescript/src/types.ts";

export type { GameEvent, GameStatus, GridPoint, Options, OverReason, Side, Tile };

/** The next tile of one lane, waiting just outside the board at its side. */
export interface IncomingView {
  side: Side;
  line: number;
  tile: Tile;
}

export interface Snapshot {
  width: number;
  height: number;
  tileKinds: number;
  /** Row-major tile kinds. */
  tiles: Tile[];
  /** Row-major side that refills each cell. */
  cellSides: Side[];
  incoming: IncomingView[];
  score: number;
  /** Null when there is no move limit. */
  movesLeft: number | null;
  status: GameStatus;
  overReason: OverReason | null;
}

/** Implemented by both the TypeScript and the Rust (WebAssembly) engine adapters. */
export interface Engine {
  snapshot(): Snapshot;
  /** Swaps two cells and returns what happened, for the animations. */
  swap(from: GridPoint, to: GridPoint): GameEvent[];
  /** Starts a new game; options are already checked by the settings form. */
  restart(options: Required<Options>): void;
}
