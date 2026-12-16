import {
  newGame,
  setDirection,
  tick,
  tickIntervalMs,
  togglePause,
} from "../typescript/src/index.ts";
import type { GameState } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

export function createTypeScriptEngine(width = 20, height = 20, wrap = false): Engine {
  const create = () => newGame(Math.random, { width, height, wrap }).state;
  let state: GameState = create();
  return {
    snapshot: (): Snapshot => ({
      width: state.width,
      height: state.height,
      snake: state.snake.map(({ x, y }) => ({ x, y })),
      food: state.food ? { x: state.food.x, y: state.food.y } : null,
      direction: state.direction,
      score: state.score,
      status: state.status,
      intervalMs: tickIntervalMs(state),
    }),
    setDirection(direction) {
      const next = setDirection(state, direction);
      const accepted = next !== state;
      state = next;
      return accepted;
    },
    togglePause() {
      state = togglePause(state);
    },
    tick() {
      state = tick(state).state;
    },
    restart() {
      state = create();
    },
  };
}
