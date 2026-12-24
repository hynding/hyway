/**
 * Snake game logic. Tick-based, pure and UI-agnostic: the host calls `tick`
 * on its own timer (see `tick interval ms`) and renders the resulting state.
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
import type { Direction, GridPoint as Point } from "hyway/core";

export type { Direction, Point };
export type Rng = () => number;

export interface Options {
  width: number;
  height: number;
  /** Wrap around edges instead of dying on walls. */
  wrap: boolean;
  initialLength: number;
  pointsPerFood: number;
  /** Max queued direction inputs, so quick key sequences aren't lost. */
  inputBuffer: number;
  baseIntervalMs: number;
  minIntervalMs: number;
  /** Interval reduction per food eaten. */
  speedupMs: number;
}

/** The options a game has unless told otherwise; spread them under the ones to change. */
export const DEFAULT_OPTIONS: Options = {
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

export type GameStatus = "ready" | "playing" | "paused" | "won" | "lost";

export type DeathReason = "wall" | "self";

/** What a transition reports, for the renderer to animate. */
export type GameEvent =
  | { type: "move"; head: Point; tail: Point | null }
  | { type: "eat"; at: Point; score: number }
  | { type: "spawnFood"; at: Point }
  | { type: "die"; reason: DeathReason }
  | { type: "win" };

export interface GameState {
  options: Options;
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
}

export interface TickResult {
  state: GameState;
  events: GameEvent[];
}

function die(state: GameState, reason: DeathReason): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, status: "lost" };
  game = { ...game, deathReason: reason };
  events.push({ type: "die", reason });
  return { state: game, events };
}

/** Milliseconds between ticks; speeds up as food is eaten. */
export function tickIntervalMs(state: GameState): number {
  return getRampedNumber(
    state.options.baseIntervalMs,
    state.options.minIntervalMs,
    -state.options.speedupMs,
    state.foodEaten,
  );
}

/** Cells the snake does not cover, row by row. */
export function emptyCells(state: GameState): Point[] {
  const occupied = state.snake.map((part) => part.y * state.options.width + part.x);
  const free = getUnoccupiedIndices(state.options.width * state.options.height, occupied);
  return free.map((index) => ({
    x: index % state.options.width,
    y: Math.floor(index / state.options.width),
  }));
}

function placeFood(state: GameState, random: Rng): Point | null {
  return getRandomItem(emptyCells(state), random);
}

/** Scores the food under the head and places the next one; the game is won when no cell is left. */
function eat(state: GameState, random: Rng): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, score: game.score + game.options.pointsPerFood };
  game = { ...game, foodEaten: game.foodEaten + 1 };
  game = { ...game, food: null };
  events.push({ type: "eat", at: getRequiredItem(game.snake, 0), score: game.score });
  const spot = placeFood(game, random);
  if (spot === null) {
    game = { ...game, status: "won" };
    events.push({ type: "win" });
    return { state: game, events };
  }
  game = { ...game, food: spot };
  events.push({ type: "spawnFood", at: spot });
  return { state: game, events };
}

/** Creates a game in the "ready" status; call `start` (or `set direction`) to begin. */
export function newGame(options: Options, random: Rng): TickResult {
  const events: GameEvent[] = [];
  const row = Math.floor(options.height / 2);
  const middle = Math.floor(options.width / 2) + Math.floor(options.initialLength / 2);
  const headColumn = Math.min(options.width - 1, middle);
  let game: GameState = {
    options,
    snake: Array.from({ length: options.initialLength }, (_, offset) => ({
      x: headColumn - offset,
      y: row,
    })),
    direction: "right",
    inputQueue: [],
    food: null,
    score: 0,
    foodEaten: 0,
    status: "ready",
    deathReason: null,
  };
  const spot = placeFood(game, random);
  if (spot === null) return { state: game, events };
  game = { ...game, food: spot };
  events.push({ type: "spawnFood", at: spot });
  return { state: game, events };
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
