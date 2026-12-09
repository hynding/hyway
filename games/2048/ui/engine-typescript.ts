import { continueGame, move, newGame } from "../typescript/src/index.ts";
import type { GameState } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

export function createTypeScriptEngine(): Engine {
  let state: GameState = newGame().state;
  return {
    snapshot: (): Snapshot => ({
      size: state.size,
      tiles: state.tiles.map(({ id, value, row, col }) => ({ id, value, row, col })),
      score: state.score,
      best: state.best,
      status: state.status,
    }),
    move(direction) {
      const result = move(state, direction);
      state = result.state;
      return result.moved;
    },
    restart() {
      state = newGame(Math.random, {}, state.best).state;
    },
    keepPlaying() {
      state = continueGame(state);
    },
  };
}
