/**
 * Snake game logic. Tick-based, pure and UI-agnostic: the host calls `tick`
 * on its own timer (see `tickIntervalMs`) and renders the returned state.
 */

import { createRng, DELTAS, OPPOSITE, pickRandom } from "@hyway/game-core";
import type { Direction, Rng } from "@hyway/game-core";

export { createRng };
export type { Direction, Rng };

export interface Point {
  x: number;
  y: number;
}

export type GameStatus = "ready" | "playing" | "paused" | "won" | "lost";
export type DeathReason = "wall" | "self";

export interface Options {
  width?: number;
  height?: number;
  /** Wrap around edges instead of dying on walls. */
  wrap?: boolean;
  initialLength?: number;
  pointsPerFood?: number;
  /** Max queued direction inputs, so quick key sequences aren't lost. */
  inputBuffer?: number;
  baseIntervalMs?: number;
  minIntervalMs?: number;
  /** Interval reduction per food eaten. */
  speedupMs?: number;
}

export interface GameState {
  width: number;
  height: number;
  wrap: boolean;
  /** Head first. */
  snake: Point[];
  direction: Direction;
  /** Pending turns, applied one per tick. */
  inputQueue: Direction[];
  food: Point | null;
  score: number;
  foodEaten: number;
  status: GameStatus;
  deathReason: DeathReason | null;
  options: Required<Options>;
}

export type GameEvent =
  | { type: "move"; head: Point; tail: Point | null }
  | { type: "eat"; at: Point; score: number }
  | { type: "spawnFood"; at: Point }
  | { type: "die"; reason: DeathReason }
  | { type: "win" };

export interface TickResult {
  state: GameState;
  events: GameEvent[];
}

const DEFAULTS: Required<Options> = {
  width: 20,
  height: 20,
  wrap: false,
  initialLength: 3,
  pointsPerFood: 10,
  inputBuffer: 2,
  baseIntervalMs: 140,
  minIntervalMs: 60,
  speedupMs: 4,
};

/** Creates a game in the "ready" status; call `start` to begin. */
export function newGame(rng: Rng = Math.random, options: Options = {}): TickResult {
  const o = { ...DEFAULTS, ...options };
  const y = Math.floor(o.height / 2);
  const headX = Math.min(o.width - 1, Math.floor(o.width / 2) + Math.floor(o.initialLength / 2));
  const snake: Point[] = [];
  for (let i = 0; i < o.initialLength; i++) snake.push({ x: headX - i, y });
  const base: GameState = {
    width: o.width,
    height: o.height,
    wrap: o.wrap,
    snake,
    direction: "right",
    inputQueue: [],
    food: null,
    score: 0,
    foodEaten: 0,
    status: "ready",
    deathReason: null,
    options: o,
  };
  const food = placeFood(base, rng);
  return {
    state: { ...base, food },
    events: food ? [{ type: "spawnFood", at: food }] : [],
  };
}

export function start(state: GameState): GameState {
  return state.status === "ready" ? { ...state, status: "playing" } : state;
}

export function togglePause(state: GameState): GameState {
  if (state.status === "playing") return { ...state, status: "paused" };
  if (state.status === "paused") return { ...state, status: "playing" };
  return state;
}

/**
 * Queue a direction change. Reversals and repeats (relative to the last
 * queued direction) are ignored. Input while "ready" also starts the game.
 */
export function setDirection(state: GameState, dir: Direction): GameState {
  if (state.status !== "ready" && state.status !== "playing") return state;
  const last = state.inputQueue.length ? state.inputQueue[state.inputQueue.length - 1] : state.direction;
  if (dir === last || dir === OPPOSITE[last]) return state;
  if (state.inputQueue.length >= state.options.inputBuffer) return state;
  return { ...state, inputQueue: [...state.inputQueue, dir], status: "playing" };
}

/** Milliseconds between ticks for the current progress; speeds up as food is eaten. */
export function tickIntervalMs(state: GameState): number {
  const o = state.options;
  return Math.max(o.minIntervalMs, o.baseIntervalMs - state.foodEaten * o.speedupMs);
}

export function emptyCells(state: GameState): Point[] {
  const taken = new Set(state.snake.map((p) => p.y * state.width + p.x));
  const out: Point[] = [];
  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      if (!taken.has(y * state.width + x)) out.push({ x, y });
    }
  }
  return out;
}

function placeFood(state: GameState, rng: Rng): Point | null {
  return pickRandom(emptyCells(state), rng);
}

/** Advances the game one step. No-op unless status is "playing". */
export function tick(state: GameState, rng: Rng = Math.random): TickResult {
  if (state.status !== "playing") return { state, events: [] };

  const [queued, ...rest] = state.inputQueue;
  const direction = queued ?? state.direction;
  const d = DELTAS[direction];
  let head: Point = { x: state.snake[0].x + d.x, y: state.snake[0].y + d.y };

  if (state.wrap) {
    head = { x: (head.x + state.width) % state.width, y: (head.y + state.height) % state.height };
  } else if (head.x < 0 || head.y < 0 || head.x >= state.width || head.y >= state.height) {
    return die(state, direction, rest, "wall");
  }

  const eating = state.food !== null && head.x === state.food.x && head.y === state.food.y;
  // The tail vacates its cell this tick unless we are growing.
  const body = eating ? state.snake : state.snake.slice(0, -1);
  if (body.some((p) => p.x === head.x && p.y === head.y)) {
    return die(state, direction, rest, "self");
  }

  const snake = [head, ...body];
  const events: GameEvent[] = [
    { type: "move", head, tail: eating ? null : state.snake[state.snake.length - 1] },
  ];
  let next: GameState = { ...state, snake, direction, inputQueue: rest };

  if (eating) {
    const score = state.score + state.options.pointsPerFood;
    next = { ...next, score, foodEaten: state.foodEaten + 1, food: null };
    events.push({ type: "eat", at: head, score });
    const food = placeFood(next, rng);
    if (food) {
      next = { ...next, food };
      events.push({ type: "spawnFood", at: food });
    } else {
      next = { ...next, status: "won" };
      events.push({ type: "win" });
    }
  }
  return { state: next, events };
}

function die(state: GameState, direction: Direction, rest: Direction[], reason: DeathReason): TickResult {
  return {
    state: { ...state, direction, inputQueue: rest, status: "lost", deathReason: reason },
    events: [{ type: "die", reason }],
  };
}
