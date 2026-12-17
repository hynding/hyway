import type {
  Action,
  Attack,
  GameStatus,
  Movement,
  ObstacleKind,
} from "../typescript/src/types.ts";

export type { Action, Attack, GameStatus, Movement, ObstacleKind };

/** An entity's hit box in world units: left edge, altitude of its bottom edge, size. */
export interface Box {
  x: number;
  altitude: number;
  width: number;
  height: number;
}

export interface PlayerView extends Box {
  movement: Movement;
  movementTicks: number;
  attack: Attack;
  attackTicks: number;
}

export interface ObstacleView extends Box {
  id: number;
  kind: ObstacleKind;
  defeated: boolean;
  /** Ticks since it spawned or was defeated. */
  ticks: number;
}

export interface ProjectileView extends Box {
  id: number;
}

export interface Snapshot {
  status: GameStatus;
  /** What hit the player, once "lost". */
  deathCause: ObstacleKind | null;
  /** Ticks since the hit; drives the death animation. */
  deathTicks: number;
  /** World units scrolled so far; drives the parallax layers. */
  distance: number;
  speed: number;
  level: number;
  score: number;
  player: PlayerView;
  obstacles: ObstacleView[];
  projectiles: ProjectileView[];
}

/** Implemented by both the TypeScript and the Rust (WebAssembly) engine adapters. */
export interface Engine {
  snapshot(): Snapshot;
  /** Input while "ready" starts the game. */
  act(action: Action): void;
  togglePause(): void;
  /** One fixed step of 1/60 s. */
  tick(): void;
  restart(): void;
}

/** Implemented by the DOM-element and canvas renderers. */
export interface SceneRenderer {
  render(snapshot: Snapshot): void;
}

/** Caps a page can set from its query string, e.g. `?maxSpeed=24&maxWaveSize=2`. */
export interface Caps {
  maxSpeed?: number;
  maxWaveSize?: number;
}
