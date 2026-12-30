import { getCountedItems, getRequiredItem } from "hyway/core";
import type {
  Attack,
  GameStatus,
  Movement,
  Obstacle,
  ObstacleKind,
  Projectile,
  Rect,
} from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** Gives a flat array's numbers one after another. */
type Next = () => number;

const STATUS_WORDS: readonly GameStatus[] = ["ready", "playing", "paused", "lost"];

const OBSTACLE_KIND_WORDS: readonly ObstacleKind[] = ["hurdle", "beam", "drone", "brute"];

const getRect = (next: Next): Rect => ({ x: next(), y: next(), width: next(), height: next() });

const MOVEMENT_WORDS: readonly Movement[] = ["running", "jumping", "falling", "sliding"];

const ATTACK_WORDS: readonly Attack[] = ["none", "shooting", "kicking"];

const getObstacle = (next: Next): Obstacle => ({
  id: next(),
  kind: getRequiredItem(OBSTACLE_KIND_WORDS, next()),
  body: getRect(next),
  defeated: next() === 1,
  ticks: next(),
});

const getProjectile = (next: Next): Projectile => ({ id: next(), body: getRect(next) });

/** The value `read` makes of a flat array's numbers. */
const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {
  let index = 0;
  return read(() => {
    index += 1;
    return getRequiredItem(flat, index - 1);
  });
};

/** Shape of the wasm-bindgen `RunnerGame` class (see `rust/src/wasm.rs`). */
export interface RustGame {
  snapshot(): Float64Array;
  act(action: string): void;
  toggle_pause(): void;
  tick(): void;
  restart(): void;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot =>
      getFlatValue(game.snapshot(), (next) => ({
        status: getRequiredItem(STATUS_WORDS, next()),
        deathCause: next() === 0 ? null : getRequiredItem(OBSTACLE_KIND_WORDS, next()),
        deathTicks: next(),
        distance: next(),
        speed: next(),
        level: next(),
        score: next(),
        playerBody: getRect(next),
        movement: getRequiredItem(MOVEMENT_WORDS, next()),
        movementTicks: next(),
        attack: getRequiredItem(ATTACK_WORDS, next()),
        attackTicks: next(),
        obstacles: getCountedItems(next(), () => getObstacle(next)),
        projectiles: getCountedItems(next(), () => getProjectile(next)),
      })),
    act: (action) => {
      game.act(action);
    },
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
