import { getRequiredItem, getRequiredItems } from "hyway/core";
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

/** Numbers a rect takes. */
const RECT_SIZE = 4;

/** The rects a flat `[x, y, width, height, ...]` array holds. */
const getRectList = (flat: Int32Array): Rect[] =>
  Array.from({ length: flat.length / RECT_SIZE }, (_, index) => {
    const [x, y, width, height] = getRequiredItems(flat, index * RECT_SIZE, RECT_SIZE);
    return { x, y, width, height };
  });

/** Gives a flat array's numbers one after another. */
type Next = () => number;

const OBSTACLE_KIND_WORDS: readonly ObstacleKind[] = ["hurdle", "beam", "drone", "brute"];

const getRect = (next: Next): Rect => ({ x: next(), y: next(), width: next(), height: next() });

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
  status(): string;
  death_cause(): string | undefined;
  death_ticks(): number;
  distance(): number;
  speed(): number;
  level(): number;
  score(): number;
  player_body(): Int32Array;
  movement(): string;
  movement_ticks(): number;
  attack(): string;
  attack_ticks(): number;
  obstacles(): Float64Array;
  projectiles(): Float64Array;
  act(action: string): void;
  toggle_pause(): void;
  tick(): void;
  restart(): void;
}

/** The Rust game as an engine: its flat values turned back into the game's own. */
export function createRustEngine(game: RustGame): Engine {
  return {
    snapshot: (): Snapshot => ({
      status: game.status() as GameStatus,
      deathCause: (game.death_cause() as ObstacleKind | undefined) ?? null,
      deathTicks: game.death_ticks(),
      distance: game.distance(),
      speed: game.speed(),
      level: game.level(),
      score: game.score(),
      playerBody: getRequiredItem(getRectList(game.player_body()), 0),
      movement: game.movement() as Movement,
      movementTicks: game.movement_ticks(),
      attack: game.attack() as Attack,
      attackTicks: game.attack_ticks(),
      obstacles: getFlatValue(game.obstacles(), (next) =>
        Array.from({ length: next() }, () => getObstacle(next)),
      ),
      projectiles: getFlatValue(game.projectiles(), (next) =>
        Array.from({ length: next() }, () => getProjectile(next)),
      ),
    }),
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
