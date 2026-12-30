import type { Direction, GameStatus, GridPoint } from "../typescript/src/index.ts";

/** What a renderer reads from a game, whichever language runs it. */
export interface Snapshot {
  width: number;
  height: number;
  rocks: readonly GridPoint[];
  /** The gems not collected yet, in the level's order. */
  gems: readonly GridPoint[];
  piece: GridPoint;
  moves: number;
  /** The fewest slides that solve the level from its start, if it can be solved. */
  par: number | null;
  status: GameStatus;
}

/** What a renderer drives: implemented over the TypeScript game and over the Rust one. */
export interface Engine {
  snapshot(): Snapshot;
  /**
   * Slides the piece until a rock or the edge stops it, collecting every gem on the way.
   * A blocked slide, or one after the level is won, changes nothing and costs no move.
   */
  slide(direction: Direction): void;
  /** The same level from its start: the piece back where it began and every gem back in place. */
  restart(): void;
  newLevel(): void;
  /** The first slide of the solution from here, if there is one. */
  hint(): Direction | null;
}
