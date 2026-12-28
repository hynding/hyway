import { getCellSides, getWaitingTiles, newGame, swap } from "../typescript/src/index.ts";
import type { GameState, Options, Rng } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** The TypeScript game as an engine: it starts from `options` and draws from `random`. */
export function createTypeScriptEngine(options: Options, random: Rng): Engine {
  let state: GameState = newGame(options, random);
  return {
    snapshot: (): Snapshot => ({
      width: state.options.width,
      height: state.options.height,
      tileKinds: state.options.tileKinds,
      tiles: [...state.tiles],
      cellSides: [...getCellSides(state)],
      incoming: [...getWaitingTiles(state)],
      score: state.score,
      movesLeft: state.movesLeft,
      status: state.status,
      overReason: state.overReason,
    }),
    swap(pair) {
      const result = swap(state, pair, random);
      state = result.state;
      return result.events;
    },
    restart() {
      state = newGame(options, random);
    },
  };
}
