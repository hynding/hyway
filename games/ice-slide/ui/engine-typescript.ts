import { newGame, restart, slide, solve } from "../typescript/src/index.ts";
import type { GameState } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

export function createTypeScriptEngine(): Engine {
  let state: GameState = newGame();
  return {
    snapshot: (): Snapshot => ({
      width: state.level.width,
      height: state.level.height,
      rocks: state.level.rocks,
      gems: state.gems,
      piece: state.piece,
      moves: state.moves,
      par: state.par,
      status: state.status,
    }),
    slide(direction) {
      const result = slide(state, direction);
      state = result.state;
      return result.moved;
    },
    hint: () => solve(state)?.[0] ?? null,
    restart() {
      state = restart(state);
    },
    newLevel() {
      state = newGame();
    },
  };
}
