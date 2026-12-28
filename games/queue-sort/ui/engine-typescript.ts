import { getSolution, newGame, pour, restart, selectQueue, undo } from "../typescript/src/index.ts";
import type { GameState, Options, Rng } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** The TypeScript game as an engine: it starts from `options` and draws from `random`. */
export function createTypeScriptEngine(options: Options, random: Rng): Engine {
  let state: GameState = newGame(options, random);
  return {
    snapshot: (): Snapshot => ({
      queueSize: state.board.queueSize,
      queues: [...state.board.queues],
      selected: state.selected,
      moves: state.history.length,
      status: state.status,
    }),
    selectQueue(queue) {
      const result = selectQueue(state, queue);
      state = result.state;
      return result.events;
    },
    pour(from, to) {
      const result = pour(state, from, to);
      state = result.state;
      return result.events;
    },
    undo() {
      const result = undo(state);
      state = result.state;
      return result.events;
    },
    restart() {
      state = restart(state);
    },
    solution: () => getSolution(state),
  };
}
