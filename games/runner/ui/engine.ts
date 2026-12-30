import type {
  Action,
  Attack,
  GameStatus,
  Movement,
  Obstacle,
  ObstacleKind,
  Projectile,
  Rect,
} from "../typescript/src/index.ts";

/** What a renderer reads from a game, whichever language runs it. */
export interface Snapshot {
  status: GameStatus;
  /** What hit the player. */
  deathCause: ObstacleKind | null;
  /** Ticks since the player was hit; drives the death animation. */
  deathTicks: number;
  /** World units scrolled so far. */
  distance: number;
  /** World units scrolled per tick; rises each level up to `max speed`. */
  speed: number;
  /** The level of difficulty: one per `level distance` run. */
  level: number;
  /** Points for the distance run and for each defeated obstacle. */
  score: number;
  /** The player's hit box, lower in a slide. */
  playerBody: Rect;
  movement: Movement;
  /** Ticks since `movement` last changed; drives animation. */
  movementTicks: number;
  attack: Attack;
  /** Ticks since `attack` started. */
  attackTicks: number;
  obstacles: readonly Obstacle[];
  projectiles: readonly Projectile[];
}

/** What a renderer drives: implemented over the TypeScript game and over the Rust one. */
export interface Engine {
  snapshot(): Snapshot;
  /**
   * Does an action for the player: jump, slide, shoot or kick. One that cannot run yet waits a few
   * ticks for its chance, and a slide in the air also drops the player faster. An action while the
   * game is ready starts it.
   */
  act(action: Action): void;
  /** Pauses a game that is being played, or resumes a paused one. */
  togglePause(): void;
  /**
   * Advances the game by one tick. While it is lost it only counts `death ticks`, so the host can time
   * a death animation; in any other status but playing it does nothing.
   */
  tick(): void;
  restart(): void;
}
