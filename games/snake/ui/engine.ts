import type { Direction, GameStatus, Point } from "../typescript/src/index.ts";

/** What a renderer reads from a game, whichever language runs it. */
export interface Snapshot {
  width: number;
  height: number;
  /** Head first. */
  snake: readonly Point[];
  food: Point | null;
  direction: Direction;
  score: number;
  status: GameStatus;
  /** Milliseconds between ticks; speeds up as food is eaten. */
  intervalMs: number;
}

/** What a renderer drives: implemented over the TypeScript game and over the Rust one. */
export interface Engine {
  snapshot(): Snapshot;
  /**
   * Queue a direction change. Reversals and repeats (relative to the last
   * queued direction) are ignored. Input while "ready" also starts the game.
   */
  setDirection(turn: Direction): boolean;
  togglePause(): void;
  /** Advances the game one step. Does nothing unless the status is "playing". */
  tick(): void;
  restart(): void;
}
