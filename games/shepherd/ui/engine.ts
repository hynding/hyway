import type { Critter, GameEvent, GameStatus, Kind } from "../typescript/src/index.ts";

/** What a renderer reads from a game, whichever language runs it. */
export interface Snapshot {
  /** Every critter known to be in a pen, in the order they arrived. */
  pens: readonly Critter[];
  /** The critter waiting to be sorted. */
  critter: Critter;
  /** The round being played, from 1 up to the rounds option. */
  round: number;
  /** Critters to sort before the game ends, 1 to 50. */
  rounds: number;
  playerScore: number;
  shepherdScore: number;
  status: GameStatus;
}

/** What a renderer drives: implemented over the TypeScript game and over the Rust one. */
export interface Engine {
  snapshot(): Snapshot;
  /**
   * Sorts the waiting critter as `choice`, asks the shepherd for its guess, scores both, then
   * brings the next critter or ends the game. Does nothing once the game is over.
   */
  sort(choice: Kind): GameEvent[];
  restart(): void;
}
