import { getHint, newGame, restart, slide } from "../typescript/src/index.ts";
import type { GameState, Options, Rng } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** The TypeScript game as an engine: it starts from `options` and draws from `random`. */
export function createTypeScriptEngine(options: Options, random: Rng): Engine {
  let state: GameState = newGame(options, random);
  return {
    snapshot: (): Snapshot => ({
      width: state.level.width,
      height: state.level.height,
      rocks: [...state.level.rocks],
      gems: [...state.gems],
      piece: state.piece,
      moves: state.moves,
      par: state.par,
      status: state.status,
    }),
    slide(direction) {
      state = slide(state, direction).state;
    },
    restart() {
      state = restart(state);
    },
    newLevel() {
      state = newGame(options, random);
    },
    hint: () => getHint(state),
  };
}
