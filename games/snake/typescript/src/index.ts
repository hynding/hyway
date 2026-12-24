/**
 * Snake game logic. Tick-based, pure and UI-agnostic: the host calls `tick`
 * on its own timer (see `tickIntervalMs`) and renders the returned state.
 */

import {
  getRampedNumber,
  getRandomItem,
  getRequiredItem,
  getSteppedPoint,
  getUnoccupiedIndices,
  getWrappedPoint,
  isDirectionQueueable,
  isPointInGrid,
  isSameGridPoint,
} from "hyway/core";
import type { Direction } from "hyway/core";

export type { Direction };
export type Rng = () => number; // returns [0, 1)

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
  let game = state;
  if (game.status === "ready") game = { ...game, status: "playing" };
  return game;
}

export function togglePause(state: GameState): GameState {
  let game = state;
  if (game.status === "playing") {
    game = { ...game, status: "paused" };
  } else if (game.status === "paused") {
    game = { ...game, status: "playing" };
  }
  return game;
}

/**
 * Queue a direction change. Reversals and repeats (relative to the last
 * queued direction) are ignored. Input while "ready" also starts the game.
 */
export function setDirection(state: GameState, turn: Direction): GameState {
  if (state.status !== "ready" && state.status !== "playing") return state;
  if (!isDirectionQueueable(state.inputQueue, state.direction, turn, state.options.inputBuffer)) {
    return state;
  }
  return { ...state, inputQueue: [...state.inputQueue, turn], status: "playing" };
}

/** Milliseconds between ticks for the current progress; speeds up as food is eaten. */
export function tickIntervalMs(state: GameState): number {
  const o = state.options;
  return getRampedNumber(o.baseIntervalMs, o.minIntervalMs, -o.speedupMs, state.foodEaten);
}

export function emptyCells(state: GameState): Point[] {
  const w = state.width;
  return getUnoccupiedIndices(
    w * state.height,
    state.snake.map((p) => p.y * w + p.x),
  ).map((i) => ({
    x: i % w,
    y: Math.floor(i / w),
  }));
}

function placeFood(state: GameState, rng: Rng): Point | null {
  return getRandomItem(emptyCells(state), rng);
}

/** Takes the next queued direction, if any, as the direction of travel. */
function takeQueuedDirection(state: GameState): GameState {
  if (state.inputQueue.length === 0) return state;
  return {
    ...state,
    direction: getRequiredItem(state.inputQueue, 0),
    inputQueue: state.inputQueue.slice(1),
  };
}

/** Where the head goes next, wrapped if the board wraps; nothing when it would leave the board. */
function getNextHead(state: GameState): Point | null {
  const stepped = getSteppedPoint(getRequiredItem(state.snake, 0), state.direction);
  if (state.options.wrap) {
    return getWrappedPoint(stepped, state.options.width, state.options.height);
  }
  if (isPointInGrid(stepped, state.options.width, state.options.height)) return stepped;
  return null;
}

/** Scores the food under the head and places new food, or wins when the board is full. */
function eat(state: GameState, rng: Rng): TickResult {
  const score = state.score + state.options.pointsPerFood;
  const fed: GameState = { ...state, score, foodEaten: state.foodEaten + 1, food: null };
  const events: GameEvent[] = [{ type: "eat", at: getRequiredItem(state.snake, 0), score }];
  const food = placeFood(fed, rng);
  if (food === null) {
    return { state: { ...fed, status: "won" }, events: [...events, { type: "win" }] };
  }
  return { state: { ...fed, food }, events: [...events, { type: "spawnFood", at: food }] };
}

/** Advances the game one step. Does nothing unless the status is "playing". */
export function tick(state: GameState, random: Rng): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  if (game.status !== "playing") return { state: game, events };
  game = takeQueuedDirection(game);
  const next = getNextHead(game);
  if (next === null) {
    const dieResult = die(game, "wall");
    game = dieResult.state;
    events.push(...dieResult.events);
    return { state: game, events };
  }
  const isEating = game.food !== null && isSameGridPoint(next, game.food);
  const body = isEating ? game.snake : game.snake.slice(0, -1);
  if (body.some((each) => isSameGridPoint(each, next))) {
    const dieResult = die(game, "self");
    game = dieResult.state;
    events.push(...dieResult.events);
    return { state: game, events };
  }
  const tail = isEating ? null : getRequiredItem(game.snake, game.snake.length - 1);
  game = { ...game, snake: [next, ...body] };
  events.push({ type: "move", head: next, tail });
  if (isEating) {
    const eatResult = eat(game, random);
    game = eatResult.state;
    events.push(...eatResult.events);
  }
  return { state: game, events };
}

function die(state: GameState, reason: DeathReason): TickResult {
  return {
    state: { ...state, status: "lost", deathReason: reason },
    events: [{ type: "die", reason }],
  };
}
