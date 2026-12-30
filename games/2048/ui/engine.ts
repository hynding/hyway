import type { Direction, GameStatus, Tile } from "../typescript/src/index.ts";

/** What a renderer reads from a game, whichever language runs it. */
export interface Snapshot {
  /** Rows and columns. */
  width: number;
  /** Rows and columns. */
  height: number;
  tiles: readonly Tile[];
  score: number;
  /** The highest score of the games played in a row. */
  best: number;
  status: GameStatus;
}

/** What a renderer drives: implemented over the TypeScript game and over the Rust one. */
export interface Engine {
  snapshot(): Snapshot;
  /**
   * A whole turn. Changes nothing when the slide changes nothing, and once the game is won or lost.
   */
  move(direction: Direction): void;
  /** Starts over with the same options; the best score and the ids already given are kept. */
  restart(): void;
  /** The player goes on after reaching the target. */
  continueGame(): void;
}
