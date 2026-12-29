import { continueGame, move, newGame, playAgain } from "../typescript/src/index.ts";
import type { GameState, Options, Rng } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** The TypeScript game as an engine: it starts from `options` and draws from `random`. */
export function createTypeScriptEngine(options: Options, random: Rng): Engine {
  let state: GameState = newGame(options, random).state;
  return {
    snapshot: (): Snapshot => ({
      width: state.options.size,
      height: state.options.size,
      tiles: [...state.tiles],
      score: state.score,
      best: state.best,
      status: state.status,
    }),
    move(direction) {
      state = move(state, direction, random).state;
    },
    restart() {
      state = playAgain(state, random).state;
    },
    continueGame() {
      state = continueGame(state);
    },
  };
}
