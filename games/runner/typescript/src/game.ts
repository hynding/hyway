import { getRandomItem, isRectOverlapping } from "hyway/core";
import {
  DISTANCE_PER_POINT,
  PLAYER_WIDTH,
  PLAYER_X,
  POINTS_PER_DEFEAT,
  PROJECTILE_HEIGHT,
  PROJECTILE_SPEED,
  PROJECTILE_WIDTH,
  VIEW_WIDTH,
} from "./constants.ts";
import {
  isObstacleDefeatableBy,
  isObstacleGone,
  movedObstacle,
  obstacleRect,
  obstacleStartX,
} from "./obstacles.ts";
import { resolveOptions } from "./options.ts";
import {
  attacked,
  fastFallen,
  isAirborne,
  jumped,
  kickRect,
  muzzleAltitude,
  NEW_PLAYER,
  playerRect,
  slid,
  steppedPlayer,
} from "./player.ts";
import { spawnGap, speed, waveSize } from "./progression.ts";
import type {
  Action,
  GameEvent,
  GameState,
  Obstacle,
  Options,
  Player,
  Projectile,
  Rng,
  TickResult,
} from "./types.ts";
import { WAVE_PATTERNS, waveLength } from "./waves.ts";

const NO_EVENTS: TickResult["events"] = [];

/** Creates a game in the "ready" status; the first action (or `start`) begins it. Throws a RangeError on invalid options. */
export function newGame(options: Options = {}): GameState {
  const resolved = resolveOptions(options);
  return {
    status: "ready",
    distance: 0,
    nextWaveDistance: resolved.baseSpawnGap,
    player: NEW_PLAYER,
    obstacles: [],
    projectiles: [],
    bufferedActions: [],
    defeated: 0,
    score: 0,
    deathCause: null,
    deathTicks: 0,
    nextId: 1,
    options: resolved,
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

function withPlayer(
  state: GameState,
  player: Player | null,
  events: GameEvent[],
): TickResult | null {
  return player ? { state: { ...state, player }, events } : null;
}

function shot(state: GameState, player: Player | null): TickResult | null {
  if (!player) return null;
  const projectile: Projectile = {
    id: state.nextId,
    x: PLAYER_X + PLAYER_WIDTH,
    altitude: muzzleAltitude(player),
  };
  return {
    state: {
      ...state,
      player,
      projectiles: [...state.projectiles, projectile],
      nextId: state.nextId + 1,
    },
    events: [{ type: "shoot", projectileId: projectile.id }],
  };
}

/** Runs an action now, or returns null when the player can't do it yet. */
function performed(state: GameState, action: Action): TickResult | null {
  const player = state.player;
  switch (action) {
    case "jump":
      return withPlayer(state, jumped(player), [{ type: "jump" }]);
    case "slide":
      return withPlayer(state, slid(player), [{ type: "slide" }]);
    case "shoot":
      return shot(state, attacked(player, "shooting"));
    case "kick":
      return withPlayer(state, attacked(player, "kicking"), [{ type: "kick" }]);
  }
}

/** Keeps one pending copy of each action, with a fresh timer. */
function buffered(state: GameState, action: Action): GameState {
  const others = state.bufferedActions.filter((entry) => entry.action !== action);
  const entry = { action, ticksLeft: state.options.actionBufferTicks };
  return { ...state, bufferedActions: [...others, entry] };
}

/**
 * Runs an action for the player: jump (up), slide (down), shoot (right) or kick (left).
 * An action that can't run yet (a jump in the air, a second attack) waits a few ticks for its chance,
 * and a slide in the air also drops the player faster. An action while "ready" starts the game.
 */
export function act(state: GameState, action: Action): TickResult {
  const started = start(state);
  if (started.status !== "playing") return { state, events: NO_EVENTS };
  const result = performed(started, action);
  if (result) return result;
  const falling =
    action === "slide" && isAirborne(started.player)
      ? { ...started, player: fastFallen(started.player) }
      : started;
  return { state: buffered(falling, action), events: NO_EVENTS };
}

function runBufferedActions(state: GameState): TickResult {
  let next: GameState = { ...state, bufferedActions: [] };
  const events: GameEvent[] = [];
  for (const entry of state.bufferedActions) {
    const result = performed(next, entry.action);
    if (result) {
      next = result.state;
      events.push(...result.events);
    } else if (entry.ticksLeft > 1) {
      next = {
        ...next,
        bufferedActions: [...next.bufferedActions, { ...entry, ticksLeft: entry.ticksLeft - 1 }],
      };
    }
  }
  return { state: next, events };
}

function scrolled(state: GameState): GameState {
  const pace = speed(state);
  return {
    ...state,
    distance: state.distance + pace,
    obstacles: state.obstacles.map((obstacle) => movedObstacle(obstacle, pace)),
    projectiles: state.projectiles.map((projectile) => ({
      ...projectile,
      x: projectile.x + PROJECTILE_SPEED,
    })),
  };
}

function defeatedObstacle(obstacle: Obstacle): Obstacle {
  return { ...obstacle, defeated: true, ticks: 0 };
}

function projectileRect(projectile: Projectile) {
  return {
    x: projectile.x,
    y: projectile.altitude,
    width: PROJECTILE_WIDTH,
    height: PROJECTILE_HEIGHT,
  };
}

/** Each shot removes the first drone it touches, and itself. */
function resolveShots(state: GameState): TickResult {
  let obstacles = state.obstacles;
  const projectiles: Projectile[] = [];
  const events: GameEvent[] = [];
  for (const projectile of state.projectiles) {
    const target = obstacles.find(
      (obstacle) =>
        isObstacleDefeatableBy(obstacle, "shoot") &&
        isRectOverlapping(projectileRect(projectile), obstacleRect(obstacle)),
    );
    if (!target) {
      projectiles.push(projectile);
      continue;
    }
    obstacles = obstacles.map((obstacle) =>
      obstacle === target ? defeatedObstacle(obstacle) : obstacle,
    );
    events.push({ type: "defeat", obstacleId: target.id, kind: target.kind });
  }
  return {
    state: { ...state, obstacles, projectiles, defeated: state.defeated + events.length },
    events,
  };
}

/** A kick removes every chaser within reach behind the player. */
function resolveKicks(state: GameState): TickResult {
  if (state.player.attack !== "kicking") return { state, events: NO_EVENTS };
  const reach = kickRect(state.player);
  const events: GameEvent[] = [];
  const obstacles = state.obstacles.map((obstacle) => {
    if (
      !isObstacleDefeatableBy(obstacle, "kick") ||
      !isRectOverlapping(reach, obstacleRect(obstacle))
    ) {
      return obstacle;
    }
    events.push({ type: "defeat", obstacleId: obstacle.id, kind: obstacle.kind });
    return defeatedObstacle(obstacle);
  });
  return { state: { ...state, obstacles, defeated: state.defeated + events.length }, events };
}

function collidedObstacle(state: GameState): Obstacle | null {
  const body = playerRect(state.player);
  return (
    state.obstacles.find(
      (obstacle) => !obstacle.defeated && isRectOverlapping(body, obstacleRect(obstacle)),
    ) ?? null
  );
}

function pruned(state: GameState): GameState {
  return {
    ...state,
    obstacles: state.obstacles.filter((obstacle) => !isObstacleGone(obstacle)),
    projectiles: state.projectiles.filter((projectile) => projectile.x <= VIEW_WIDTH),
  };
}

/** Spawns the next wave once the distance reaches it, picking a random pattern no bigger than the wave size. */
function spawnedWave(state: GameState, random: Rng): TickResult {
  if (state.distance < state.nextWaveDistance) return { state, events: NO_EVENTS };
  const size = waveSize(state);
  const wave = getRandomItem(
    WAVE_PATTERNS.filter((pattern) => pattern.length <= size),
    random,
  );
  if (wave === null) throw new RangeError(`No wave pattern has at most ${size} obstacles`);
  const obstacles: Obstacle[] = wave.map((entry, i) => ({
    id: state.nextId + i,
    kind: entry.kind,
    x: obstacleStartX(entry.kind, entry.offset),
    defeated: false,
    ticks: 0,
  }));
  return {
    state: {
      ...state,
      obstacles: [...state.obstacles, ...obstacles],
      nextId: state.nextId + obstacles.length,
      nextWaveDistance: state.distance + waveLength(wave) + spawnGap(state),
    },
    events: obstacles.map((obstacle) => ({
      type: "spawn",
      obstacleId: obstacle.id,
      kind: obstacle.kind,
    })),
  };
}

function scored(state: GameState): GameState {
  return {
    ...state,
    score: Math.floor(state.distance / DISTANCE_PER_POINT) + state.defeated * POINTS_PER_DEFEAT,
  };
}

/**
 * Advances the game one tick (1/60 s). While "lost" it only counts `deathTicks`, so the host can time
 * a death animation; in any other status but "playing" it does nothing.
 */
export function tick(state: GameState, random: Rng = Math.random): TickResult {
  if (state.status === "lost") {
    return { state: { ...state, deathTicks: state.deathTicks + 1 }, events: NO_EVENTS };
  }
  if (state.status !== "playing") return { state, events: NO_EVENTS };
  const actions = runBufferedActions(state);
  const stepped = steppedPlayer(actions.state.player);
  const shots = resolveShots(scrolled({ ...actions.state, player: stepped.player }));
  const kicks = resolveKicks(shots.state);
  const events = [...actions.events, ...stepped.events, ...shots.events, ...kicks.events];

  const hit = collidedObstacle(kicks.state);
  if (hit) {
    const lost = scored({ ...kicks.state, status: "lost", deathCause: hit.kind });
    return { state: lost, events: [...events, { type: "die", cause: hit.kind }] };
  }
  const spawned = spawnedWave(pruned(kicks.state), random);
  return { state: scored(spawned.state), events: [...events, ...spawned.events] };
}
