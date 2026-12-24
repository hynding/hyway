import {
  newGame,
  setDirection,
  tick,
  tickIntervalMs,
  togglePause,
} from "../typescript/src/index.ts";
import type { GameState, Options, Rng } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** The TypeScript game as an engine: it starts from `options` and draws from `random`. */
export function createTypeScriptEngine(options: Options, random: Rng): Engine {
  let state: GameState = newGame(options, random).state;
  return {
    snapshot: (): Snapshot => ({
      width: state.options.width,
      height: state.options.height,
      snake: [...state.snake],
      food: state.food,
      direction: state.direction,
      score: state.score,
      status: state.status,
      intervalMs: tickIntervalMs(state),
    }),
    setDirection(turn) {
      const next = setDirection(state, turn);
      const isAccepted = next !== state;
      state = next;
      return isAccepted;
    },
    togglePause() {
      state = togglePause(state);
    },
    tick() {
      state = tick(state, random).state;
    },
    restart() {
      state = newGame(options, random).state;
    },
  };
}
