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
  /** Also clear a filled box of one kind; its size comes from the match size (see `boxSize`). */
  boxMatches?: boolean;
  /** A box match also clears every tile within `blastRadius` of it. Needs `boxMatches`. */
  explodingBoxes?: boolean;
  /** Steps (diagonals count as one) from a box that an explosion reaches: 1 to half the longest side. */
  blastRadius?: number;
}

/** The sides of the box that counts as a match, either way round. */
export interface BoxSize {
  short: number;
  long: number;
}

/** A tile blown up by an exploding box, `ring` steps away from it. */
export interface Explosion {
  cell: GridPoint;
  ring: number;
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
  /** `cells` are every cleared cell, exploded ones included, row by row. */
  | { type: "clear"; cells: GridPoint[]; exploded: Explosion[]; chain: number; points: number }
  /** `incoming` is each lane's next tile once this drop has landed. */
  | { type: "drop"; drops: Drop[]; incoming: Tile[] }
  | { type: "over"; reason: OverReason };

export interface SwapResult {
  state: GameState;
  events: GameEvent[];
}
