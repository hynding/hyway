import type {
  GameEvent,
  GameStatus,
  OverReason,
  Side,
  TilePair,
  WaitingTile,
} from "../typescript/src/index.ts";

/** What a renderer reads from a game, whichever language runs it. */
export interface Snapshot {
  /** Columns, 3 to 16. */
  width: number;
  /** Rows, 3 to 16. */
  height: number;
  /** Kinds of tile, 3 to 8. */
  tileKinds: number;
  /** The kind of each tile, from 0 up, in rows from the top; full between moves. */
  tiles: readonly number[][];
  /** The side whose new tiles reach each cell, in rows from the top. */
  cellSides: readonly Side[][];
  /** The next tile of each lane, in the order of `lanes`. */
  incoming: readonly WaitingTile[];
  score: number;
  /** What is left of the move limit, if any. */
  movesLeft: number | null;
  status: GameStatus;
  overReason: OverReason | null;
}

/** What a renderer drives: implemented over the TypeScript game and over the Rust one. */
export interface Engine {
  snapshot(): Snapshot;
  /**
   * Swaps two neighbouring tiles. A swap that lines up a match clears it, refills from the sides
   * and clears any chains that follow, then counts as a move. Any other swap (or one after the
   * game is over) is rejected and changes nothing.
   */
  swap(pair: TilePair): GameEvent[];
  restart(): void;
}
