export type Rng = () => number; // returns [0, 1)

/** Up jumps, down slides, right shoots, left kicks. */
export type Action = "jump" | "slide" | "shoot" | "kick";
export type ObstacleKind = "hurdle" | "beam" | "drone" | "brute";
export type Movement = "running" | "jumping" | "falling" | "sliding";
export type Attack = "none" | "shooting" | "kicking";
export type GameStatus = "ready" | "playing" | "paused" | "lost";
/** Where an obstacle enters the view from. */
export type Approach = "ahead" | "behind";

export interface Player {
  altitude: number;
  /** Vertical speed; positive is up. */
  velocity: number;
  movement: Movement;
  /** Ticks since `movement` last changed; drives animation. */
  movementTicks: number;
  slideTicksLeft: number;
  attack: Attack;
  /** Ticks since `attack` started. */
  attackTicks: number;
}

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  /** Left edge. */
  x: number;
  defeated: boolean;
  /** Ticks since it spawned or was defeated; drives animation. */
  ticks: number;
}

export interface Projectile {
  id: number;
  x: number;
  altitude: number;
}

/** An action that could not run yet; retried each tick until it runs or expires. */
export interface BufferedAction {
  action: Action;
  ticksLeft: number;
}

export interface Options {
  /** World units per tick at the start. */
  baseSpeed?: number;
  maxSpeed?: number;
  /** Speed added per level. */
  speedStep?: number;
  /** Distance per level; speed, spawn gap and wave size change once per level. */
  levelDistance?: number;
  /** Distance between waves of obstacles at the start. */
  baseSpawnGap?: number;
  minSpawnGap?: number;
  /** Spawn gap removed per level. */
  spawnGapStep?: number;
  /** Most obstacles in one wave. */
  maxWaveSize?: number;
  /** Levels between each increase of the wave size. */
  levelsPerWaveSize?: number;
  /** Ticks an action waits for its chance to run, so quick key sequences aren't lost. */
  actionBufferTicks?: number;
}

export interface GameState {
  status: GameStatus;
  /** World units scrolled so far. */
  distance: number;
  /** Distance at which the next wave spawns. */
  nextWaveDistance: number;
  player: Player;
  obstacles: Obstacle[];
  projectiles: Projectile[];
  bufferedActions: BufferedAction[];
  defeated: number;
  score: number;
  deathCause: ObstacleKind | null;
  /** Ticks since the player was hit; drives the death animation. */
  deathTicks: number;
  nextId: number;
  options: Required<Options>;
}

export type GameEvent =
  | { type: "jump" }
  | { type: "land" }
  | { type: "slide" }
  | { type: "shoot"; projectileId: number }
  | { type: "kick" }
  | { type: "defeat"; obstacleId: number; kind: ObstacleKind }
  | { type: "spawn"; obstacleId: number; kind: ObstacleKind }
  | { type: "die"; cause: ObstacleKind };

export interface TickResult {
  state: GameState;
  events: GameEvent[];
}
