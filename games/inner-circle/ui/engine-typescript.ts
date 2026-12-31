import { getWorth, headTo, newGame, steer, tick, togglePause } from "../typescript/src/index.ts";
import type { GameState, Options, Rng } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** The TypeScript game as an engine: it starts from `options` and draws from `random`. */
export function createTypeScriptEngine(options: Options, random: Rng): Engine {
  let state: GameState = newGame(options, random).state;
  return {
    snapshot: (): Snapshot => ({
      status: state.status,
      player: state.player,
      target: state.target,
      spot: state.spot,
      worth: getWorth(state),
      balls: state.balls,
      collected: state.collected,
      score: state.score,
    }),
    steer(way) {
      state = steer(state, way);
    },
    headTo(place) {
      state = headTo(state, place);
    },
    togglePause() {
      state = togglePause(state);
    },
    tick() {
      const result = tick(state, random);
      state = result.state;
      return result.events;
    },
    restart() {
      const result = newGame(options, random);
      state = result.state;
      return result.events;
    },
  };
}
