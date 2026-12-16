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
import type { GameState } from "../typescript/src/index.ts";
import type { Caps, Engine, Snapshot } from "./engine.ts";

function toSnapshot(state: GameState): Snapshot {
  const body = playerRect(state.player);
  const { movement, movementTicks, attack, attackTicks } = state.player;
  return {
    status: state.status,
    deathCause: state.deathCause,
    deathTicks: state.deathTicks,
    distance: state.distance,
    speed: speed(state),
    level: level(state),
    score: state.score,
    player: {
      x: body.x,
      altitude: body.y,
      width: body.width,
      height: body.height,
      movement,
      movementTicks,
      attack,
      attackTicks,
    },
    obstacles: state.obstacles.map((obstacle) => {
      const box = obstacleRect(obstacle);
      const { id, kind, defeated, ticks } = obstacle;
      return {
        id,
        kind,
        defeated,
        ticks,
        x: box.x,
        altitude: box.y,
        width: box.width,
        height: box.height,
      };
    }),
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
