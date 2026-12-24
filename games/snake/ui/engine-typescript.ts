import {
  DEFAULT_OPTIONS,
  newGame,
  setDirection,
  tick,
  tickIntervalMs,
  togglePause,
} from "../typescript/src/index.ts";
import type { GameState, Options } from "../typescript/src/index.ts";
import { BOARD_HEIGHT, BOARD_WIDTH } from "./constants.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** Wraps the TypeScript game as an Engine, on the shared board size unless `options` say otherwise. */
export function createTypeScriptEngine(options: Partial<Options> = {}): Engine {
  const board = { ...DEFAULT_OPTIONS, width: BOARD_WIDTH, height: BOARD_HEIGHT, ...options };
  const create = () => newGame(board, Math.random).state;
  let state: GameState = create();
  return {
    snapshot: (): Snapshot => ({
      width: state.options.width,
      height: state.options.height,
      snake: state.snake.map(({ x, y }) => ({ x, y })),
      food: state.food ? { x: state.food.x, y: state.food.y } : null,
      direction: state.direction,
      score: state.score,
      status: state.status,
      intervalMs: tickIntervalMs(state),
    }),
    setDirection(direction) {
      const next = setDirection(state, direction);
      const isAccepted = next !== state;
      state = next;
      return isAccepted;
    },
    togglePause() {
      state = togglePause(state);
    },
    tick() {
      state = tick(state, Math.random).state;
    },
    restart() {
      state = create();
    },
  };
}
