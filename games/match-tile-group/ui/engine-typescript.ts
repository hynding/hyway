import { getRequiredItem } from "hyway/core";
import { cellSide, lanes, newGame, swap } from "../typescript/src/index.ts";
import type { GameState, Options } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

function toSnapshot(state: GameState): Snapshot {
  const { width, height } = state;
  const cells = Array.from({ length: width * height }, (_, i) => ({
    x: i % width,
    y: Math.floor(i / width),
  }));
  return {
    width,
    height,
    tileKinds: state.options.tileKinds,
    tiles: state.tiles,
    cellSides: cells.map((point) => cellSide(state, point)),
    incoming: lanes(state).map((lane, i) => ({
      side: lane.side,
      line: lane.line,
      tile: getRequiredItem(state.incoming, i),
    })),
    score: state.score,
    movesLeft: state.movesLeft,
    status: state.status,
    overReason: state.overReason,
  };
}

export function createTypeScriptEngine(options: Required<Options>): Engine {
  let state = newGame(options);
  let snapshot = toSnapshot(state);
  return {
    snapshot: () => snapshot,
    swap(from, to) {
      const result = swap(state, from, to);
      state = result.state;
      snapshot = toSnapshot(state);
      return result.events;
    },
    restart(next) {
      state = newGame(next);
      snapshot = toSnapshot(state);
    },
  };
}
