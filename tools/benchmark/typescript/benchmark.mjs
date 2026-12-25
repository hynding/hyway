import { getSeededRandom } from "hyway/core";

import * as iceSlide from "../../../games/ice-slide/typescript/src/index.ts";
import * as snake from "../../../games/snake/typescript/src/index.ts";
import { getNanoseconds } from "./getNanoseconds.mjs";

/** Calls made between two looks at the clock. */
const BATCH = 100;
const SEED = 1;
/** As many cells as snake's own board, in one row that wraps, so a snake can go on for ever. */
const RING_LENGTH = 400;
const SNAKE_LENGTHS = [3, 40, 200];
const DIRECTIONS = ["up", "right", "down", "left"];
/** One level of the default size for both languages, whose seeds give different ones. */
const LEVEL = [
  "...#.*.#",
  ".....*.*",
  "#...#.#.",
  "......#.",
  ".##....#",
  "*.....@.",
  ".#......",
  ".....*..",
];
const CELLS = { ".": "ice", "#": "rock", "*": "gem", "@": "piece" };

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
  let game = getRingGame(SNAKE_LENGTHS[0]);
  let meals = 0;
  while (game.status === "playing") {
    const [head] = game.snake;
    game = snake.tick({ ...game, food: { x: (head.x + 1) % RING_LENGTH, y: 0 } }, random).state;
    meals++;
  }
  return meals;
};

const getNewLevelRun = () => {
  const random = getSeededRandom(SEED);
  return () => {
    iceSlide.newGame(iceSlide.DEFAULT_OPTIONS, random);
    return 1;
  };
};

const getLevelGame = () =>
  iceSlide.fromGrid(LEVEL.map((row) => Array.from(row, (symbol) => CELLS[symbol])));

/** One slide each way, from the start again each time, so that the level is never won. */
const getSlideRun = () => {
  let game = getLevelGame();
  return () => {
    game = iceSlide.restart(game);
    for (const direction of DIRECTIONS) game = iceSlide.slide(game, direction).state;
    return DIRECTIONS.length;
  };
};

const getSolutionRun = () => {
  const game = getLevelGame();
  return () => {
    iceSlide.getSolution(game);
    return 1;
  };
};

const RUNS = [
  ...SNAKE_LENGTHS.map((length) => [`snake: tick, length ${length}`, getTickRun(length)]),
  ["snake: tick that eats", runMeals],
  ["ice slide: new game", getNewLevelRun()],
  ["ice slide: slide", getSlideRun()],
  ["ice slide: solution", getSolutionRun()],
];

for (const [name, run] of RUNS) {
  console.log(`${name}: ${Math.round(getNanoseconds(run)).toLocaleString("en-US")} ns`);
}
