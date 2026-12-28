import { newGame, sort } from "../typescript/src/index.ts";
import type { GameState, Options, Rng } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** The TypeScript game as an engine: it starts from `options` and draws from `random`. */
export function createTypeScriptEngine(options: Options, random: Rng): Engine {
  let state: GameState = newGame(options, random);
  return {
    snapshot: (): Snapshot => ({
      pens: [...state.pens],
      critter: state.critter,
      round: state.round,
      rounds: state.options.rounds,
      playerScore: state.playerScore,
      shepherdScore: state.shepherdScore,
      status: state.status,
    }),
    sort(choice) {
      const result = sort(state, choice, random);
      state = result.state;
      return result.events;
    },
    restart() {
      state = newGame(options, random);
    },
  };
}
