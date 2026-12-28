import { getSeededRandom } from "hyway/core";

import * as snake from "../../../../games/snake/typescript/src/index.ts";

/** Calls made between two looks at the clock. */
const BATCH = 100;
const SEED = 1;
/** As many cells as snake's own board, in one row that wraps, so a snake can go on for ever. */
const RING_LENGTH = 400;
const LENGTHS = [3, 40, 200];

const getRingGame = (initialLength) => {
  const options = {
    ...snake.DEFAULT_OPTIONS,
    width: RING_LENGTH,
    height: 1,
    wrap: true,
    initialLength,
  };
  const { state } = snake.newGame(options, getSeededRandom(SEED));
  return { ...snake.start(state), food: null };
};

const getTickRun = (length) => {
  const random = getSeededRandom(SEED);
  let game = getRingGame(length);
  return () => {
    for (let call = 0; call < BATCH; call++) game = snake.tick(game, random).state;
    return BATCH;
  };
};

/** Every tick eats, from a snake of 3 until the board is full. */
const runMeals = () => {
  const random = getSeededRandom(SEED);
  let game = getRingGame(LENGTHS[0]);
  let meals = 0;
  while (game.status === "playing") {
    const [head] = game.snake;
    game = snake.tick({ ...game, food: { x: (head.x + 1) % RING_LENGTH, y: 0 } }, random).state;
    meals++;
  }
  return meals;
};

export const snakeRuns = [
  ...LENGTHS.map((length) => [`snake: tick, length ${length}`, getTickRun(length)]),
  ["snake: tick that eats", runMeals],
];
