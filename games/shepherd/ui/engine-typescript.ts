import { newGame, sort } from "../typescript/src/index.ts";
import type { GameState, Pen } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

function toSnapshot(state: GameState): Snapshot {
  return {
    pens: state.pens.flatMap((critter) =>
      critter.kind === "stray"
        ? []
        : [{ pen: critter.kind satisfies Pen, features: critter.features }],
    ),
    critter: state.critter.features,
    round: state.round,
    rounds: state.options.rounds,
    playerScore: state.playerScore,
    shepherdScore: state.shepherdScore,
    status: state.status,
  };
}

/** Wraps the TypeScript game as an Engine. */
export function createTypeScriptEngine(): Engine {
  let state = newGame({}, Math.random);
  return {
    snapshot: () => toSnapshot(state),
    sort(choice) {
      const result = sort(state, choice, Math.random);
      state = result.state;
      return result.events;
    },
    restart() {
      state = newGame({}, Math.random);
    },
  };
}
