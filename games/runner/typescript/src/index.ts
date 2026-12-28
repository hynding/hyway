/**
 * Infinite runner in a wide 2.4:1 view. Jump hurdles, slide under beams, shoot drones and kick the
 * brutes chasing from behind, as speed and waves of obstacles build up to configurable caps.
 * Tick-based, pure and UI-agnostic: the host calls `tick` 60 times a second, sends actions with
 * `act`, and renders the resulting state. Distances are whole world units and times are ticks;
 * altitude grows upward from the ground, and x grows rightward across the view.
 */

import {
  getCountedItems,
  getRampedNumber,
  getRandomItem,
  getRequiredItem,
  isRectOverlapping,
} from "hyway/core";
import type { Rect } from "hyway/core";

export type { Rect };
export type Rng = () => number;

/** How often the host calls `tick`. */
export const TICKS_PER_SECOND = 60;

/** The width of the view, 2.4 times its height: close to the 2.39:1 cinema ratio. */
export const VIEW_WIDTH = 2400;

/** The height of the view. */
export const VIEW_HEIGHT = 1000;

/** The most obstacles a wave in `wave pieces` has, and so the highest max wave size. */
export const LARGEST_WAVE_SIZE = 3;

/** World units run for one point. */
const DISTANCE_PER_POINT = 10;

/** Points for each obstacle shot or kicked. */
const POINTS_PER_DEFEAT = 50;

/** How many waves `wave pieces` holds, numbered from 0. */
const WAVE_COUNT = 10;

/** Every wave, piece by piece. */
const WAVE_PIECES: readonly WavePiece[] = [
  { wave: 0, kind: "hurdle", offset: 0 },
  { wave: 1, kind: "beam", offset: 0 },
  { wave: 2, kind: "drone", offset: 0 },
  { wave: 3, kind: "brute", offset: 0 },
  { wave: 4, kind: "hurdle", offset: 0 },
  { wave: 4, kind: "drone", offset: 600 },
  { wave: 5, kind: "beam", offset: 0 },
  { wave: 5, kind: "hurdle", offset: 900 },
  { wave: 6, kind: "hurdle", offset: 0 },
  { wave: 6, kind: "brute", offset: 0 },
  { wave: 7, kind: "drone", offset: 0 },
  { wave: 7, kind: "beam", offset: 700 },
  { wave: 8, kind: "hurdle", offset: 0 },
  { wave: 8, kind: "beam", offset: 900 },
  { wave: 8, kind: "drone", offset: 1700 },
  { wave: 9, kind: "beam", offset: 0 },
  { wave: 9, kind: "drone", offset: 700 },
  { wave: 9, kind: "brute", offset: 0 },
];

/** The player's left edge, which never moves. */
const PLAYER_X = 480;

/** The player's width. */
const PLAYER_WIDTH = 80;

/** The player's height on its feet. */
const PLAYER_HEIGHT = 160;

/** The player's height in a slide. */
const SLIDING_HEIGHT = 70;

/** Upward speed at the start of a jump; gravity takes it to an apex of 240 in 15 ticks. */
const JUMP_VELOCITY = 30;

/** Speed lost on every tick in the air. */
const GRAVITY = 2;

/** Downward speed that a slide in the air snaps to, so the player lands sooner. */
const FAST_FALL_VELOCITY = 24;

/** Ticks a slide lasts. */
const SLIDE_DURATION = 36;

/** Ticks a shot keeps the player's arms. */
const SHOOT_DURATION = 12;

/** Ticks a kick keeps them. */
const KICK_DURATION = 16;

/** Altitude of a shot above the player's feet. */
const MUZZLE_HEIGHT = 100;

/** Altitude of a shot in a slide. */
const SLIDING_MUZZLE_HEIGHT = 40;

/** A shot's width. */
const PROJECTILE_WIDTH = 24;

/** A shot's height. */
const PROJECTILE_HEIGHT = 12;

/** A brute's width, which it starts behind the view by. */
const BRUTE_WIDTH = 100;

/** World units a brute gains on the player per tick. */
const BRUTE_SPEED = 8;

/** World units a drone flies per tick, on top of the scroll speed. */
const DRONE_SPEED = 3;

/** How far behind the player a kick reaches. */
const KICK_REACH = 70;

/** How high above the player's feet a kick reaches. */
const KICK_HEIGHT = 120;

/** World units a shot flies per tick. */
const PROJECTILE_SPEED = 48;

/** Obstacles this far past the left edge are dropped. */
const REMOVE_MARGIN = 200;

export interface Options {
  /** World units per tick at the start. */
  baseSpeed: number;
  maxSpeed: number;
  /** Speed added per level. */
  speedStep: number;
  /** Distance per level; speed, spawn gap and wave size change once per level. */
  levelDistance: number;
  /** Distance between waves of obstacles at the start. */
  baseSpawnGap: number;
  minSpawnGap: number;
  /** Spawn gap removed per level. */
  spawnGapStep: number;
  /** Most obstacles in one wave. */
  maxWaveSize: number;
  /** Levels between each increase of the wave size. */
  levelsPerWaveSize: number;
  /** Ticks an action waits for its chance to run, so quick key sequences aren't lost. */
  actionBufferTicks: number;
}

/** The options a game has unless told otherwise; spread them under the ones to change. */
export const DEFAULT_OPTIONS: Options = {
  baseSpeed: 15,
  maxSpeed: 36,
  speedStep: 1,
  levelDistance: 3000,
  baseSpawnGap: 1400,
  minSpawnGap: 500,
  spawnGapStep: 40,
  maxWaveSize: 3,
  levelsPerWaveSize: 8,
  actionBufferTicks: 8,
};

export type GameStatus = "ready" | "playing" | "paused" | "lost";

/** What the player can do. */
export type Action = "jump" | "slide" | "shoot" | "kick";

export type ObstacleKind = "hurdle" | "beam" | "drone" | "brute";

/** What the player's legs do. */
export type Movement = "running" | "jumping" | "falling" | "sliding";

/** What the player's arms do. */
export type Attack = "none" | "shooting" | "kicking";

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  /** Its hit box; y is the altitude of its bottom edge. */
  body: Rect;
  defeated: boolean;
  /** Ticks since it spawned or was defeated; drives animation. */
  ticks: number;
}

export interface Projectile {
  id: number;
  /** Its hit box; y is the altitude of its bottom edge. */
  body: Rect;
}

/** An action that could not run yet, retried each tick until it runs or expires. */
export interface BufferedAction {
  action: Action;
  ticksLeft: number;
}

/** One obstacle of a wave. */
export interface WavePiece {
  /** The number of its wave. */
  wave: number;
  kind: ObstacleKind;
  /** Distance into the wave: further ahead for obstacles ahead, further back for chasers. */
  offset: number;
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

export interface GameState {
  options: Options;
  status: GameStatus;
  /** World units scrolled so far. */
  distance: number;
  /** Distance at which the next wave spawns. */
  nextWaveDistance: number;
  /** How high the player's feet are. */
  altitude: number;
  /** The player's vertical speed; positive is up. */
  velocity: number;
  movement: Movement;
  /** Ticks since `movement` last changed; drives animation. */
  movementTicks: number;
  slideTicksLeft: number;
  attack: Attack;
  /** Ticks since `attack` started. */
  attackTicks: number;
  obstacles: Obstacle[];
  projectiles: Projectile[];
  bufferedActions: BufferedAction[];
  /** Obstacles shot or kicked so far. */
  defeated: number;
  /** What hit the player. */
  deathCause: ObstacleKind | null;
  /** Ticks since the player was hit; drives the death animation. */
  deathTicks: number;
  nextId: number;
}

export interface TickResult {
  state: GameState;
  events: GameEvent[];
}

/** A game that waits for its first action. */
export function newGame(options: Options): GameState {
  if (options.baseSpeed < 1) throw new RangeError("base speed must be at least 1");
  if (options.maxSpeed < options.baseSpeed) {
    throw new RangeError("max speed must be at least the base speed");
  }
  if (options.levelDistance < 1) throw new RangeError("level distance must be at least 1");
  if (options.minSpawnGap > options.baseSpawnGap) {
    throw new RangeError("min spawn gap must be at most the base spawn gap");
  }
  if (options.maxWaveSize < 1 || options.maxWaveSize > LARGEST_WAVE_SIZE) {
    throw new RangeError(`max wave size must be between 1 and ${LARGEST_WAVE_SIZE}`);
  }
  if (options.levelsPerWaveSize < 1) {
    throw new RangeError("levels per wave size must be at least 1");
  }
  return readyGame(options);
}

/** The state every game starts from. */
function readyGame(options: Options): GameState {
  const game: GameState = {
    options,
    status: "ready",
    distance: 0,
    nextWaveDistance: options.baseSpawnGap,
    altitude: 0,
    velocity: 0,
    movement: "running",
    movementTicks: 0,
    slideTicksLeft: 0,
    attack: "none",
    attackTicks: 0,
    obstacles: [],
    projectiles: [],
    bufferedActions: [],
    defeated: 0,
    deathCause: null,
    deathTicks: 0,
    nextId: 1,
  };
  return game;
}

/** Starts a game that is ready. */
export function start(state: GameState): GameState {
  let game = state;
  if (game.status === "ready") game = { ...game, status: "playing" };
  return game;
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

/** Points for the distance run and for each defeated obstacle. */
export function getScore(state: GameState): number {
  return Math.floor(state.distance / DISTANCE_PER_POINT) + state.defeated * POINTS_PER_DEFEAT;
}

/** The level of difficulty: one per `level distance` run. */
export function getLevel(state: GameState): number {
  return Math.floor(state.distance / state.options.levelDistance);
}

/** World units scrolled per tick; rises each level up to `max speed`. */
export function getSpeed(state: GameState): number {
  return getRampedNumber(
    state.options.baseSpeed,
    state.options.maxSpeed,
    state.options.speedStep,
    getLevel(state),
  );
}

/** Distance between waves; shrinks each level down to `min spawn gap`. */
export function getSpawnGap(state: GameState): number {
  return getRampedNumber(
    state.options.baseSpawnGap,
    state.options.minSpawnGap,
    -state.options.spawnGapStep,
    getLevel(state),
  );
}

/**
 * Most obstacles in the next wave; grows every `levels per wave size` levels up to
 * `max wave size`.
 */
export function getWaveSize(state: GameState): number {
  return getRampedNumber(
    1,
    state.options.maxWaveSize,
    1,
    Math.floor(getLevel(state) / state.options.levelsPerWaveSize),
  );
}

/** The pieces of the wave numbered `picked`. */
function getPickedPieces(picked: number): WavePiece[] {
  return WAVE_PIECES.filter((piece) => piece.wave === picked);
}

/** How many obstacles the wave numbered `picked` has. */
function getWaveLength(picked: number): number {
  const pieces = getPickedPieces(picked);
  return pieces.length;
}

/** Brings one obstacle of a wave to the edge of the view it comes from. */
function spawnObstacle(state: GameState, piece: WavePiece): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  const body = getObstacleBody(piece.kind, getStartX(piece));
  game = {
    ...game,
    obstacles: [
      ...game.obstacles,
      { id: game.nextId, kind: piece.kind, body, defeated: false, ticks: 0 },
    ],
  };
  events.push({ type: "spawn", obstacleId: game.nextId, kind: piece.kind });
  game = { ...game, nextId: game.nextId + 1 };
  return { state: game, events };
}

/**
 * Brings the next wave once the distance reaches it: a random one no bigger than the wave size.
 * The gap to the one after it is measured from the wave's last obstacle.
 */
function spawnWave(state: GameState, random: Rng): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  if (game.distance < game.nextWaveDistance) return { state: game, events };
  const most = getWaveSize(game);
  const fitting = getCountedItems(WAVE_COUNT, (wave) => wave).filter(
    (wave) => getWaveLength(wave) <= most,
  );
  const picked = getRandomItem(fitting, random);
  if (picked === null) return { state: game, events };
  const reach = game.distance + getSpawnGap(game);
  for (const piece of getPickedPieces(picked)) {
    const spawnObstacleResult = spawnObstacle(game, piece);
    game = spawnObstacleResult.state;
    events.push(...spawnObstacleResult.events);
    game = { ...game, nextWaveDistance: Math.max(game.nextWaveDistance, reach + piece.offset) };
  }
  return { state: game, events };
}

/** Whether the player is off the ground. */
export function isAirborne(state: GameState): boolean {
  return state.altitude > 0 || state.velocity > 0;
}

/** The player's hit box, lower in a slide. */
export function getPlayerBody(state: GameState): Rect {
  const tall = state.movement === "sliding" ? SLIDING_HEIGHT : PLAYER_HEIGHT;
  return { x: PLAYER_X, y: state.altitude, width: PLAYER_WIDTH, height: tall };
}

/** Changes what the legs do and starts its animation over. */
function takeUp(state: GameState, next: Movement): GameState {
  if (state.movement === next) return state;
  return { ...state, movement: next, movementTicks: 0 };
}

/** One tick of a jump or a fall. */
function stepAir(state: GameState): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, altitude: game.altitude + game.velocity };
  if (game.altitude <= 0) {
    game = { ...game, altitude: 0, velocity: 0 };
    game = takeUp(game, "running");
    events.push({ type: "land" });
    return { state: game, events };
  }
  game = { ...game, velocity: game.velocity - GRAVITY };
  if (game.velocity > 0) game = takeUp(game, "jumping");
  if (game.velocity <= 0) game = takeUp(game, "falling");
  return { state: game, events };
}

/** One tick of a slide. */
function stepSlide(state: GameState): GameState {
  let game = state;
  if (game.movement !== "sliding") return game;
  game = { ...game, slideTicksLeft: game.slideTicksLeft - 1 };
  if (game.slideTicksLeft === 0) game = takeUp(game, "running");
  return game;
}

/** One tick of a shot or a kick. */
function stepAttack(state: GameState): GameState {
  let game = state;
  if (game.attack === "none") return game;
  game = { ...game, attackTicks: game.attackTicks + 1 };
  const duration = game.attack === "shooting" ? SHOOT_DURATION : KICK_DURATION;
  if (game.attackTicks < duration) return game;
  game = { ...game, attack: "none", attackTicks: 0 };
  return game;
}

/** Advances the player's physics and timers by one tick. */
function stepPlayer(state: GameState): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, movementTicks: game.movementTicks + 1 };
  if (isAirborne(game)) {
    const stepAirResult = stepAir(game);
    game = stepAirResult.state;
    events.push(...stepAirResult.events);
  } else {
    game = stepSlide(game);
  }
  game = stepAttack(game);
  return { state: game, events };
}

/**
 * Whether the player can do an action now: jump and slide on the ground, and attack when no other
 * attack is running.
 */
function isPossible(state: GameState, action: Action): boolean {
  if (action === "jump" || action === "slide") return !isAirborne(state);
  return state.attack === "none";
}

/** Leaves the ground, also out of a slide. */
function startJump(state: GameState): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, velocity: JUMP_VELOCITY, slideTicksLeft: 0 };
  game = takeUp(game, "jumping");
  events.push({ type: "jump" });
  return { state: game, events };
}

/** Starts a slide, or makes the one that is running last. */
function startSlide(state: GameState): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, slideTicksLeft: SLIDE_DURATION };
  game = takeUp(game, "sliding");
  events.push({ type: "slide" });
  return { state: game, events };
}

/** Fires a shot from in front of the player. */
function startShot(state: GameState): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, attack: "shooting", attackTicks: 0 };
  const muzzle = game.movement === "sliding" ? SLIDING_MUZZLE_HEIGHT : MUZZLE_HEIGHT;
  const body = {
    x: PLAYER_X + PLAYER_WIDTH,
    y: game.altitude + muzzle,
    width: PROJECTILE_WIDTH,
    height: PROJECTILE_HEIGHT,
  };
  game = { ...game, projectiles: [...game.projectiles, { id: game.nextId, body }] };
  events.push({ type: "shoot", projectileId: game.nextId });
  game = { ...game, nextId: game.nextId + 1 };
  return { state: game, events };
}

/** Kicks at what is behind the player. */
function startKick(state: GameState): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, attack: "kicking", attackTicks: 0 };
  events.push({ type: "kick" });
  return { state: game, events };
}

/** Does an action that is possible. */
function perform(state: GameState, action: Action): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  if (action === "jump") {
    const startJumpResult = startJump(game);
    game = startJumpResult.state;
    events.push(...startJumpResult.events);
  } else if (action === "slide") {
    const startSlideResult = startSlide(game);
    game = startSlideResult.state;
    events.push(...startSlideResult.events);
  } else if (action === "shoot") {
    const startShotResult = startShot(game);
    game = startShotResult.state;
    events.push(...startShotResult.events);
  } else {
    const startKickResult = startKick(game);
    game = startKickResult.state;
    events.push(...startKickResult.events);
  }
  return { state: game, events };
}

/** Keeps one pending copy of an action, with a fresh timer. */
function bufferAction(state: GameState, action: Action): GameState {
  let game = state;
  const others = game.bufferedActions.filter((waiting) => waiting.action !== action);
  game = { ...game, bufferedActions: others };
  game = {
    ...game,
    bufferedActions: [
      ...game.bufferedActions,
      { action, ticksLeft: game.options.actionBufferTicks },
    ],
  };
  return game;
}

/**
 * Does an action for the player: jump, slide, shoot or kick. One that cannot run yet waits a few
 * ticks for its chance, and a slide in the air also drops the player faster. An action while the
 * game is ready starts it.
 */
export function act(state: GameState, action: Action): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = start(game);
  if (game.status !== "playing") return { state: game, events };
  if (isPossible(game, action)) {
    const performResult = perform(game, action);
    game = performResult.state;
    events.push(...performResult.events);
    return { state: game, events };
  }
  if (action === "slide") {
    game = { ...game, velocity: Math.min(game.velocity, -FAST_FALL_VELOCITY) };
  }
  game = bufferAction(game, action);
  return { state: game, events };
}

/** Does the waiting actions that have become possible and drops the ones whose time is up. */
function retryActions(state: GameState): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  const waitingActions = game.bufferedActions;
  game = { ...game, bufferedActions: [] };
  for (const waiting of waitingActions) {
    if (isPossible(game, waiting.action)) {
      const performResult = perform(game, waiting.action);
      game = performResult.state;
      events.push(...performResult.events);
    } else if (waiting.ticksLeft > 1) {
      const left = waiting.ticksLeft - 1;
      game = {
        ...game,
        bufferedActions: [...game.bufferedActions, { ...waiting, ticksLeft: left }],
      };
    }
  }
  return { state: game, events };
}

/** The hit box of an obstacle of the kind whose left edge is at `x`. */
export function getObstacleBody(kind: ObstacleKind, x: number): Rect {
  if (kind === "hurdle") return { x, y: 0, width: 60, height: 80 };
  if (kind === "beam") return { x, y: 110, width: 140, height: 890 };
  if (kind === "drone") return { x, y: 60, width: 90, height: 200 };
  return { x, y: 0, width: BRUTE_WIDTH, height: 260 };
}

/** Where an obstacle of a wave starts: ahead of the view, or behind it for a brute. */
function getStartX(piece: WavePiece): number {
  if (piece.kind === "brute") return -BRUTE_WIDTH - piece.offset;
  return VIEW_WIDTH + piece.offset;
}

/**
 * How far an obstacle moves in one tick as the world scrolls by `pace`: defeated ones and ones
 * ahead go left, and a brute closes in from behind.
 */
function getObstacleStep(obstacle: Obstacle, pace: number): number {
  if (obstacle.defeated) return -pace;
  if (obstacle.kind === "brute") return BRUTE_SPEED;
  if (obstacle.kind === "drone") return -pace - DRONE_SPEED;
  return -pace;
}

/** A hit box moved along x. */
function getMovedBody(body: Rect, step: number): Rect {
  return { ...body, x: body.x + step };
}

/** An obstacle one tick later. */
function getMovedObstacle(obstacle: Obstacle, pace: number): Obstacle {
  const step = getObstacleStep(obstacle, pace);
  const body = getMovedBody(obstacle.body, step);
  return { ...obstacle, body, ticks: obstacle.ticks + 1 };
}

/** A shot one tick later. */
function getMovedProjectile(projectile: Projectile): Projectile {
  const body = getMovedBody(projectile.body, PROJECTILE_SPEED);
  return { ...projectile, body };
}

/** Moves the world, the obstacles and the shots by one tick. */
function scroll(state: GameState): GameState {
  let game = state;
  const pace = getSpeed(game);
  game = { ...game, distance: game.distance + pace };
  game = { ...game, obstacles: game.obstacles.map((obstacle) => getMovedObstacle(obstacle, pace)) };
  game = {
    ...game,
    projectiles: game.projectiles.map((projectile) => getMovedProjectile(projectile)),
  };
  return game;
}

/** What a kick hits: the area behind the player and half of the player's own. */
function getKickArea(state: GameState): Rect {
  return {
    x: PLAYER_X - KICK_REACH,
    y: state.altitude,
    width: KICK_REACH + Math.floor(PLAYER_WIDTH / 2),
    height: KICK_HEIGHT,
  };
}

/** Whether a shot touches a drone, or a kick a brute. */
function isStruck(state: GameState, obstacle: Obstacle): boolean {
  if (obstacle.defeated) return false;
  if (obstacle.kind === "brute") {
    return state.attack === "kicking" && isRectOverlapping(getKickArea(state), obstacle.body);
  }
  if (obstacle.kind !== "drone") return false;
  return state.projectiles.some((projectile) => isRectOverlapping(projectile.body, obstacle.body));
}

/** Whether a shot has hit none of `targets` and is still in the view. */
function isFlyingOn(projectile: Projectile, targets: Obstacle[]): boolean {
  if (projectile.body.x > VIEW_WIDTH) return false;
  return !targets.some((target) => isRectOverlapping(projectile.body, target.body));
}

/** Marks an obstacle as defeated. */
function defeat(state: GameState, target: Obstacle): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = {
    ...game,
    obstacles: game.obstacles.map((obstacle) => getFallen(obstacle, target.id)),
    defeated: game.defeated + 1,
  };
  events.push({ type: "defeat", obstacleId: target.id, kind: target.kind });
  return { state: game, events };
}

/** The obstacle, defeated if it is the one called `target id`. */
function getFallen(obstacle: Obstacle, targetId: number): Obstacle {
  if (obstacle.id === targetId) return { ...obstacle, defeated: true, ticks: 0 };
  return obstacle;
}

/** Defeats every drone a shot touches, with the shot, and every brute a kick reaches. */
function strikeObstacles(state: GameState): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  const targets = game.obstacles.filter((obstacle) => isStruck(game, obstacle));
  game = {
    ...game,
    projectiles: game.projectiles.filter((projectile) => isFlyingOn(projectile, targets)),
  };
  for (const target of targets) {
    const defeatResult = defeat(game, target);
    game = defeatResult.state;
    events.push(...defeatResult.events);
  }
  return { state: game, events };
}

/**
 * Whether an obstacle is not yet well past the left edge. A brute that still chases always stays.
 */
function isStaying(obstacle: Obstacle): boolean {
  if (obstacle.kind === "brute" && !obstacle.defeated) return true;
  return obstacle.body.x + obstacle.body.width >= -REMOVE_MARGIN;
}

/** Ends the game. */
function die(state: GameState, cause: ObstacleKind): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, status: "lost", deathCause: cause };
  events.push({ type: "die", cause });
  return { state: game, events };
}

/**
 * Advances the game by one tick. While it is lost it only counts `death ticks`, so the host can time
 * a death animation; in any other status but playing it does nothing.
 */
export function tick(state: GameState, random: Rng): TickResult {
  const events: GameEvent[] = [];
  let game = state;
  if (game.status === "lost") game = { ...game, deathTicks: game.deathTicks + 1 };
  if (game.status !== "playing") return { state: game, events };
  const retryActionsResult = retryActions(game);
  game = retryActionsResult.state;
  events.push(...retryActionsResult.events);
  const stepPlayerResult = stepPlayer(game);
  game = stepPlayerResult.state;
  events.push(...stepPlayerResult.events);
  game = scroll(game);
  const strikeObstaclesResult = strikeObstacles(game);
  game = strikeObstaclesResult.state;
  events.push(...strikeObstaclesResult.events);
  const runner = getPlayerBody(game);
  const hits = game.obstacles.filter(
    (obstacle) => !obstacle.defeated && isRectOverlapping(obstacle.body, runner),
  );
  if (hits.length !== 0) {
    const dieResult = die(game, getRequiredItem(hits, 0).kind);
    game = dieResult.state;
    events.push(...dieResult.events);
    return { state: game, events };
  }
  game = { ...game, obstacles: game.obstacles.filter((obstacle) => isStaying(obstacle)) };
  const spawnWaveResult = spawnWave(game, random);
  game = spawnWaveResult.state;
  events.push(...spawnWaveResult.events);
  return { state: game, events };
}
