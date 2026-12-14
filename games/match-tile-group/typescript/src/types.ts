import type { GridPoint } from "hyway/core";

export type { GridPoint };

/** Returns a value in [0, 1). */
export type Rng = () => number;

/** An edge of the board that new tiles come in from. */
export type Side = "top" | "bottom" | "left" | "right";

export type GameStatus = "playing" | "over";

export type OverReason = "outOfMoves" | "noMatches";

/** A tile is its kind: 0 up to `tileKinds - 1`. */
export type Tile = number;

export interface Options {
  /** Columns, 3 to 16. */
  width?: number;
  /** Rows, 3 to 16. */
  height?: number;
  /** Tiles of one kind in a line that clear, 3 to 6. */
  matchSize?: number;
  /** Kinds of tile, 3 to 8. */
  tileKinds?: number;
  /** Edges new tiles come in from, at least one, each once. */
  sides?: readonly Side[];
  /** Moves before the game is over; null for no limit. */
  moveLimit?: number | null;
}

/**
 * One line of cells that a side fills: the cells of one column (top, bottom) or row (left, right)
 * that belong to that side, from the edge inward.
 */
export interface Lane {
  side: Side;
  /** The column or row index. */
  line: number;
  cells: GridPoint[];
}

export interface GameState {
  width: number;
  height: number;
  /** Row-major, `tiles[y * width + x]`; always full between moves. */
  tiles: Tile[];
  /** The next tile of each lane, in the order of `lanes(state)`. */
  incoming: Tile[];
  score: number;
  moves: number;
  /** Null when there is no move limit. */
  movesLeft: number | null;
  status: GameStatus;
  overReason: OverReason | null;
  options: Required<Options>;
}

/** A tile sliding to a new cell. New tiles start outside the board, beyond their side's edge. */
export interface Drop {
  from: GridPoint;
  to: GridPoint;
  tile: Tile;
  isNew: boolean;
}

export type GameEvent =
  | { type: "swap"; from: GridPoint; to: GridPoint }
  | { type: "reject"; from: GridPoint; to: GridPoint }
  | { type: "clear"; cells: GridPoint[]; chain: number; points: number }
  | { type: "drop"; drops: Drop[] }
  | { type: "over"; reason: OverReason };

export interface SwapResult {
  state: GameState;
  events: GameEvent[];
}
