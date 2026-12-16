import {
  act,
  level,
  newGame,
  obstacleRect,
  playerRect,
  speed,
  tick,
  togglePause,
} from "../typescript/src/index.ts";
import { PROJECTILE_HEIGHT, PROJECTILE_WIDTH } from "../typescript/src/constants.ts";
import type { Rect } from "hyway/core";
import type { GameState, Obstacle, Player } from "../typescript/src/index.ts";
import type { Box, Caps, Engine, ObstacleView, PlayerView, Snapshot } from "./engine.ts";

const toBox = (rect: Rect): Box => ({
  x: rect.x,
  altitude: rect.y,
  width: rect.width,
  height: rect.height,
});

const toPlayerView = (player: Player): PlayerView => ({
  ...toBox(playerRect(player)),
  movement: player.movement,
  movementTicks: player.movementTicks,
  attack: player.attack,
  attackTicks: player.attackTicks,
});

const toObstacleView = (obstacle: Obstacle): ObstacleView => ({
  ...toBox(obstacleRect(obstacle)),
  id: obstacle.id,
  kind: obstacle.kind,
  defeated: obstacle.defeated,
  ticks: obstacle.ticks,
});

function toSnapshot(state: GameState): Snapshot {
  return {
    status: state.status,
    deathCause: state.deathCause,
    deathTicks: state.deathTicks,
    distance: state.distance,
    speed: speed(state),
    level: level(state),
    score: state.score,
    player: toPlayerView(state.player),
    obstacles: state.obstacles.map(toObstacleView),
    projectiles: state.projectiles.map(({ id, x, altitude }) => ({
      id,
      x,
      altitude,
      width: PROJECTILE_WIDTH,
      height: PROJECTILE_HEIGHT,
    })),
  };
}

export function createTypeScriptEngine(caps: Caps = {}): Engine {
  const create = () => newGame(caps);
  let state: GameState = create();
  return {
    snapshot: () => toSnapshot(state),
    act(action) {
      state = act(state, action).state;
    },
    togglePause() {
      state = togglePause(state);
    },
    tick() {
      state = tick(state).state;
    },
    restart() {
      state = create();
    },
  };
}
