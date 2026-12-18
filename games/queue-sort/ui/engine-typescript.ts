import { newGame, pour, restart, selectQueue, solve, undo } from "../typescript/src/index.ts";
import type { GameState, TurnResult } from "../typescript/src/index.ts";
import type { Engine, GameEvent, Snapshot } from "./engine.ts";

export function createTypeScriptEngine(): Engine {
  let state: GameState = newGame();
  const apply = (result: TurnResult): GameEvent[] => {
    state = result.state;
    return result.events;
  };
  return {
    snapshot: (): Snapshot => ({
      queueSize: state.queueSize,
      queues: state.queues.map((queue) => [...queue]),
      selected: state.selected,
      moves: state.moves,
      status: state.status,
    }),
    selectQueue: (queue) => apply(selectQueue(state, queue)),
    pour: (from, to) => apply(pour(state, from, to)),
    undo: () => apply(undo(state)),
    restart: () => {
      state = restart(state);
    },
    newGame: (settings) => {
      state = newGame(settings);
    },
    solve: () => solve(state),
  };
}
