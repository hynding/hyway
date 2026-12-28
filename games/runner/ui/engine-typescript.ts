import {
  act,
  getLevel,
  getPlayerBody,
  getScore,
  getSpeed,
  newGame,
  tick,
  togglePause,
} from "../typescript/src/index.ts";
import type { GameState, Options, Rng } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** The TypeScript game as an engine: it starts from `options` and draws from `random`. */
export function createTypeScriptEngine(options: Options, random: Rng): Engine {
  let state: GameState = newGame(options);
  return {
    snapshot: (): Snapshot => ({
      status: state.status,
      deathCause: state.deathCause,
      deathTicks: state.deathTicks,
      distance: state.distance,
      speed: getSpeed(state),
      level: getLevel(state),
      score: getScore(state),
      playerBody: getPlayerBody(state),
      movement: state.movement,
      movementTicks: state.movementTicks,
      attack: state.attack,
      attackTicks: state.attackTicks,
      obstacles: [...state.obstacles],
      projectiles: [...state.projectiles],
    }),
    act(action) {
      state = act(state, action).state;
    },
    togglePause() {
      state = togglePause(state);
    },
    tick() {
      state = tick(state, random).state;
    },
    restart() {
      state = newGame(options);
    },
  };
}
