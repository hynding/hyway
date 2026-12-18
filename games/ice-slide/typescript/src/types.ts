import type { Direction, GridPoint } from "hyway/core";

export type { Direction, GridPoint };

/** Returns a value in [0, 1). */
export type Rng = () => number;

export interface Options {
  /** Columns, 4 to 16. */
  width?: number;
  /** Rows, 4 to 16. */
  height?: number;
  /** Rocks on the board, at most half of its cells. */
  rocks?: number;
  /** Gems to collect, 1 to 12. */
  gems?: number;
}

/** A level as it starts: where the rocks and gems are and where the piece begins. */
export interface Level {
  width: number;
  height: number;
  rocks: GridPoint[];
  gems: GridPoint[];
  start: GridPoint;
}

/** What one cell of the board shows, as `toGrid` gives it and `fromGrid` takes it. */
export type Cell = "ice" | "rock" | "gem" | "piece";

export type GameStatus = "playing" | "won";

export interface GameState {
  level: Level;
  piece: GridPoint;
  /** The gems not collected yet, in the level's order. */
  gems: GridPoint[];
  moves: number;
  /** The fewest slides that solve the level from its start; null when it has no solution. */
  par: number | null;
  status: GameStatus;
}

export type GameEvent =
  | { type: "slide"; from: GridPoint; to: GridPoint }
  /** One per gem, in the order the piece reaches them. */
  | { type: "collect"; at: GridPoint }
  | { type: "win" };

export interface SlideResult {
  state: GameState;
  moved: boolean;
  events: GameEvent[];
}
