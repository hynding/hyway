import { PROJECTILE_HEIGHT, PROJECTILE_WIDTH } from "../typescript/src/constants.ts";
import type {
  Attack,
  Engine,
  GameStatus,
  Movement,
  ObstacleKind,
  ObstacleView,
  ProjectileView,
  Snapshot,
} from "./engine.ts";

/** Shape of the wasm-bindgen `RunnerGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  status(): string;
  /** Obstacle kind, or empty while alive. */
  death_cause(): string;
  death_ticks(): number;
  distance(): number;
  speed(): number;
  level(): number;
  score(): number;
  movement(): string;
  attack(): string;
  /** `[x, altitude, width, height, movement ticks, attack ticks]`. */
  player(): Int32Array;
  /** Flat `[id, kind code, x, altitude, width, height, defeated, ticks, ...]`. */
  obstacles(): Int32Array;
  /** Flat `[id, x, altitude, ...]`. */
  projectiles(): Int32Array;
  act(action: string): boolean;
  toggle_pause(): void;
  tick(): void;
  restart(): void;
}

const OBSTACLE_STRIDE = 8;
const PROJECTILE_STRIDE = 3;

function obstacleViews(flat: Int32Array, kinds: readonly ObstacleKind[]): ObstacleView[] {
  const views: ObstacleView[] = [];
  for (let i = 0; i < flat.length; i += OBSTACLE_STRIDE) {
    const [id, kind, x, altitude, width, height, defeated, ticks] = flat.subarray(
      i,
      i + OBSTACLE_STRIDE,
    );
    views.push({
      id,
      kind: kinds[kind],
      x,
      altitude,
      width,
      height,
      defeated: defeated === 1,
      ticks,
    });
  }
  return views;
}

function projectileViews(flat: Int32Array): ProjectileView[] {
  const views: ProjectileView[] = [];
  for (let i = 0; i < flat.length; i += PROJECTILE_STRIDE) {
    const [id, x, altitude] = flat.subarray(i, i + PROJECTILE_STRIDE);
    views.push({ id, x, altitude, width: PROJECTILE_WIDTH, height: PROJECTILE_HEIGHT });
  }
  return views;
}

/** `kinds` is `RunnerGame.obstacle_kinds()` split on commas: kind names by code. */
export function createRustEngine(game: RustGame, kinds: readonly ObstacleKind[]): Engine {
  return {
    snapshot(): Snapshot {
      const [x, altitude, width, height, movementTicks, attackTicks] = game.player();
      return {
        status: game.status() as GameStatus,
        deathCause: game.death_cause() === "" ? null : (game.death_cause() as ObstacleKind),
        deathTicks: game.death_ticks(),
        distance: game.distance(),
        speed: game.speed(),
        level: game.level(),
        score: game.score(),
        player: {
          x,
          altitude,
          width,
          height,
          movement: game.movement() as Movement,
          movementTicks,
          attack: game.attack() as Attack,
          attackTicks,
        },
        obstacles: obstacleViews(game.obstacles(), kinds),
        projectiles: projectileViews(game.projectiles()),
      };
    },
    act: (action) => void game.act(action),
    togglePause: () => {
      game.toggle_pause();
    },
    tick: () => {
      game.tick();
    },
    restart: () => {
      game.restart();
    },
  };
}
