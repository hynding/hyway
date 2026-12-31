/**
 * Steer a ball in a round arena, collect the spots and dodge the balls that bounce about. Tick-based,
 * pure and UI-agnostic: the host calls `tick` 60 times a second, says where to go with `steer` or
 * `head to`, and renders the resulting state. Places are vectors on a square view that the arena
 * fills, counted from its top left corner with y growing downward; speeds are view units per tick.
 */

import {
  getBouncedVector,
  getLimitedVector,
  getRampedNumber,
  getRandomVector,
  getRequiredItem,
  getRetriedResult,
  getScaledVector,
  getVectorDifference,
  getVectorLength,
  getVectorSum,
} from "hyway/core";
import type { Vector } from "hyway/core";

export type { Vector };
export type Rng = () => number;

/** How often the host calls `tick`. */
export const TICKS_PER_SECOND = 60;

/** How far the arena reaches from its middle. The view is twice as wide and as high. */
export const ARENA_RADIUS = 500.0;

/** The size of the player's ball. */
export const PLAYER_RADIUS = 30.0;

/** The size of the balls to dodge. */
export const BALL_RADIUS = 28.0;

/** The size of a spot. */
export const SPOT_RADIUS = 16.0;

/** What a spot is worth as it turns up. */
export const MOST_WORTH = 10;

/** How long a new ball stands still and harms nobody before it starts to move. */
export const ARRIVING_TICKS = 60;

/** How much the player's speed can change in a tick. */
const GRIP = 0.8;

/**
 * The share of the way left that the player covers in a tick as it reaches the place it was sent to.
 */
const BRAKING_SHARE = 0.12;

/** How long it takes a spot to lose one of its worth, down to 1. */
const TICKS_PER_WORTH = 30;

/** How far from the player spots and balls turn up. */
const CLEAR_DISTANCE = 250.0;

/** How often a place that is clear of the player is looked for. */
const PLACE_ATTEMPTS = 30;

export interface Options {
  /** The player's highest speed, in view units per tick. */
  playerSpeed: number;
  /** The first ball's speed, in view units per tick. */
  ballSpeed: number;
  /** How much faster each new ball is than the one before. */
  ballSpeedStep: number;
  /** Balls in a new game. */
  startingBalls: number;
  /** The most balls at once. */
  maxBalls: number;
  /** Spots collected for each new ball. */
  spotsPerBall: number;
}

/** The options a game has unless told otherwise; spread them under the ones to change. */
export const DEFAULT_OPTIONS: Options = {
  playerSpeed: 8,
  ballSpeed: 4,
  ballSpeedStep: 0.25,
  startingBalls: 2,
  maxBalls: 10,
  spotsPerBall: 3,
};

export type GameStatus = "ready" | "playing" | "paused" | "lost";

/** One of the balls to dodge. */
export interface Ball {
  id: number;
  /** Its middle. */
  at: Vector;
  /** How far it goes in a tick. */
  velocity: Vector;
  /** Ticks since it came into the arena. */
  ticks: number;
}

export type GameEvent =
  | { type: "collect"; at: Vector; worth: number }
  | { type: "arrive"; ballId: number; at: Vector }
  | { type: "lose"; ballId: number };

export interface GameState {
  options: Options;
  status: GameStatus;
  /** The middle of the player's ball. */
  player: Vector;
  /** How far the player goes in a tick. */
  velocity: Vector;
  /** The way the player is steered, of length 0 when it is not. */
  heading: Vector;
  /** Where the player was sent; nothing once it is steered. */
  target: Vector | null;
  /** The middle of the spot to collect. */
  spot: Vector;
  /** Ticks since the spot turned up. */
  spotTicks: number;
  balls: Ball[];
  /** The speed of the next new ball. */
  nextBallSpeed: number;
  /** Spots collected so far. */
  collected: number;
  score: number;
  nextId: number;
}

export interface TickResult {
  state: GameState;
  events: GameEvent[];
}

/** A game with the player in the middle, waiting for its first move. */
export function newGame(options: Options, random: Rng): TickResult {
  const events: GameEvent[] = [];
  if (options.playerSpeed <= 0) throw new RangeError("player speed must be more than 0");
  if (options.ballSpeed <= 0) throw new RangeError("ball speed must be more than 0");
  if (options.ballSpeedStep < 0) throw new RangeError("ball speed step must be at least 0");
  if (options.maxBalls < options.startingBalls) {
    throw new RangeError("max balls must be at least the starting balls");
  }
  if (options.spotsPerBall < 1) throw new RangeError("spots per ball must be at least 1");
  const still = { x: 0, y: 0 };
  let game: GameState = {
    options,
    status: "ready",
    player: getMiddle(),
    velocity: still,
    heading: still,
    target: null,
    spot: getMiddle(),
    spotTicks: 0,
    balls: [],
    nextBallSpeed: options.ballSpeed,
    collected: 0,
    score: 0,
    nextId: 1,
  };
  game = placeSpot(game, random);
  for (let turn = 0; turn < options.startingBalls; turn++) {
    const addBallResult = addBall(game, random);
    game = addBallResult.state;
    events.push(...addBallResult.events);
  }
  return { state: game, events };
}

/** Pauses a game that is being played, or resumes a paused one. */
export function togglePause(state: GameState): GameState {
  let game = state;
  if (game.status === "playing") {
    game = { ...game, status: "paused" };
  } else if (game.status === "paused") {
    game = { ...game, status: "playing" };
  }
  return game;
}

/** Ends the game. */
function lose(state: GameState, toucher: Ball): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, status: "lost" };
  events.push({ type: "lose", ballId: toucher.id });
  return { state: game, events };
}

/**
 * Steers the player along `way` until it is steered otherwise, and no longer when its length is 0.
 * Steering starts a new game, and forgets where the player was sent.
 */
export function steer(state: GameState, way: Vector): GameState {
  let game = state;
  if (game.status === "lost") return game;
  game = { ...game, heading: way };
  if (getVectorLength(way) === 0) return game;
  game = { ...game, target: null };
  if (game.status === "ready") game = { ...game, status: "playing" };
  return game;
}

/** Sends the player to a place. It starts a new game. */
export function headTo(state: GameState, place: Vector): GameState {
  if (state.status !== "ready" && state.status !== "playing") return state;
  return { ...state, target: place, status: "playing" };
}

/** The velocity the player would have if it could change at once. */
function getWantedVelocity(state: GameState): Vector {
  const steered = getScaledVector(state.heading, state.options.playerSpeed);
  if (state.target === null) return getLimitedVector(steered, state.options.playerSpeed);
  const wayLeft = getVectorDifference(state.target, state.player);
  const braked = getScaledVector(wayLeft, BRAKING_SHARE);
  return getLimitedVector(braked, state.options.playerSpeed);
}

/** Moves the player by a tick, as fast as its grip and the arena let it. */
function movePlayer(state: GameState): GameState {
  let game = state;
  const wantedChange = getVectorDifference(getWantedVelocity(game), game.velocity);
  const change = getLimitedVector(wantedChange, GRIP);
  game = { ...game, velocity: getVectorSum(game.velocity, change) };
  const nextPlace = getVectorSum(game.player, game.velocity);
  game = { ...game, player: getKeptPlace(nextPlace, PLAYER_RADIUS) };
  return game;
}

/** A random place in the arena for something of a size, nothing when it is too near the player. */
function getTriedPlace(state: GameState, radius: number, random: Rng): Vector | null {
  const offset = getRandomVector(ARENA_RADIUS - radius, random);
  const place = getVectorSum(getMiddle(), offset);
  const wayThere = getVectorDifference(place, state.player);
  if (getVectorLength(wayThere) < CLEAR_DISTANCE) return null;
  return place;
}

/** A random place that is clear of the player, or the middle when none turns up. */
function getFreePlace(state: GameState, radius: number, random: Rng): Vector {
  const place = getRetriedResult(PLACE_ATTEMPTS, () => getTriedPlace(state, radius, random));
  if (place === null) return getMiddle();
  return place;
}

/** Puts a new spot in the arena. */
function placeSpot(state: GameState, random: Rng): GameState {
  return { ...state, spot: getFreePlace(state, SPOT_RADIUS, random), spotTicks: 0 };
}

/** What the spot is worth now. */
export function getWorth(state: GameState): number {
  return getRampedNumber(MOST_WORTH, 1, -1, Math.floor(state.spotTicks / TICKS_PER_WORTH));
}

/** Collects the spot when the player touches it. */
function collectSpot(state: GameState, random: Rng): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  const wayThere = getVectorDifference(game.spot, game.player);
  if (getVectorLength(wayThere) >= PLAYER_RADIUS + SPOT_RADIUS) return { state: game, events };
  events.push({ type: "collect", at: game.spot, worth: getWorth(game) });
  game = { ...game, score: game.score + getWorth(game), collected: game.collected + 1 };
  game = placeSpot(game, random);
  if (game.balls.length >= game.options.maxBalls) return { state: game, events };
  if (game.collected % game.options.spotsPerBall === 0) {
    const addBallResult = addBall(game, random);
    game = addBallResult.state;
    events.push(...addBallResult.events);
  }
  return { state: game, events };
}

/** The middle of the arena. */
export function getMiddle(): Vector {
  return { x: ARENA_RADIUS, y: ARENA_RADIUS };
}

/** Brings a ball into the arena, clear of the player, a little faster than the last. */
function addBall(state: GameState, random: Rng): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  const place = getFreePlace(game, BALL_RADIUS, random);
  const wayThere = getVectorDifference(game.player, place);
  const speed = getLimitedVector(wayThere, game.nextBallSpeed);
  game = {
    ...game,
    balls: [...game.balls, { id: game.nextId, at: place, velocity: speed, ticks: 0 }],
  };
  events.push({ type: "arrive", ballId: game.nextId, at: place });
  game = {
    ...game,
    nextBallSpeed: game.nextBallSpeed + game.options.ballSpeedStep,
    nextId: game.nextId + 1,
  };
  return { state: game, events };
}

/** The place nearest to `place` where something of a size is whole in the arena. */
function getKeptPlace(place: Vector, radius: number): Vector {
  const offset = getVectorDifference(place, getMiddle());
  const keptOffset = getLimitedVector(offset, ARENA_RADIUS - radius);
  return getVectorSum(getMiddle(), keptOffset);
}

/** Whether a ball has stood still for long enough. */
function isMoving(ball: Ball): boolean {
  return ball.ticks >= ARRIVING_TICKS;
}

/** Whether two balls touch, of which the other is another one that moves. */
function isMeeting(ball: Ball, other: Ball): boolean {
  if (other.id === ball.id || !isMoving(other)) return false;
  const wayThere = getVectorDifference(ball.at, other.at);
  return getVectorLength(wayThere) < BALL_RADIUS + BALL_RADIUS;
}

/** A ball's velocity after the wall and the first other ball it touches. */
function getBouncedVelocity(state: GameState, ball: Ball): Vector {
  const inward = getVectorDifference(getMiddle(), ball.at);
  const isAtWall = getVectorLength(inward) >= ARENA_RADIUS - BALL_RADIUS;
  const heldIn = getBouncedVector(ball.velocity, inward);
  const offWall = isAtWall ? heldIn : ball.velocity;
  const met = state.balls.filter((other) => isMeeting(ball, other));
  if (met.length === 0) return offWall;
  const apart = getVectorDifference(ball.at, getRequiredItem(met, 0).at);
  return getBouncedVector(offWall, apart);
}

/** A ball one tick later. */
function getMovedBall(state: GameState, ball: Ball): Ball {
  if (!isMoving(ball)) return { ...ball, ticks: ball.ticks + 1 };
  const speed = getBouncedVelocity(state, ball);
  const nextPlace = getVectorSum(ball.at, speed);
  const at = getKeptPlace(nextPlace, BALL_RADIUS);
  return { ...ball, at, velocity: speed, ticks: ball.ticks + 1 };
}

/** Whether a ball that moves touches the player. */
function isTouchingPlayer(state: GameState, ball: Ball): boolean {
  if (!isMoving(ball)) return false;
  const wayThere = getVectorDifference(ball.at, state.player);
  return getVectorLength(wayThere) < BALL_RADIUS + PLAYER_RADIUS;
}

/** Advances the game by one tick; in any status but playing it does nothing. */
export function tick(state: GameState, random: Rng): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  if (game.status !== "playing") return { state: game, events };
  game = movePlayer(game);
  game = {
    ...game,
    balls: game.balls.map((ball) => getMovedBall(game, ball)),
    spotTicks: game.spotTicks + 1,
  };
  const touchers = game.balls.filter((ball) => isTouchingPlayer(game, ball));
  if (touchers.length !== 0) {
    const loseResult = lose(game, getRequiredItem(touchers, 0));
    game = loseResult.state;
    events.push(...loseResult.events);
    return { state: game, events };
  }
  const collectSpotResult = collectSpot(game, random);
  game = collectSpotResult.state;
  events.push(...collectSpotResult.events);
  return { state: game, events };
}
