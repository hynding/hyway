import type { Ball, GameEvent, GameStatus, Vector } from "../typescript/src/index.ts";

/** What a renderer reads from a game, whichever language runs it. */
export interface Snapshot {
  status: GameStatus;
  /** The middle of the player's ball. */
  player: Vector;
  /** Where the player was sent; nothing once it is steered. */
  target: Vector | null;
  /** The middle of the spot to collect. */
  spot: Vector;
  /** What the spot is worth now. */
  worth: number;
  balls: readonly Ball[];
  /** Spots collected so far. */
  collected: number;
  score: number;
}

/** What a renderer drives: implemented over the TypeScript game and over the Rust one. */
export interface Engine {
  snapshot(): Snapshot;
  /**
   * Steers the player along `way` until it is steered otherwise, and no longer when its length is 0.
   * Steering starts a new game, and forgets where the player was sent.
   */
  steer(way: Vector): void;
  /** Sends the player to a place. It starts a new game. */
  headTo(place: Vector): void;
  /** Pauses a game that is being played, or resumes a paused one. */
  togglePause(): void;
  /** Advances the game by one tick; in any status but playing it does nothing. */
  tick(): GameEvent[];
  restart(): GameEvent[];
}
