import { getSeededRandom } from "hyway/core";

import * as iceSlide from "../../../../games/ice-slide/typescript/src/index.ts";

const SEED = 1;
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

const getNewGameRun = () => {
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

export const iceSlideRuns = [
  ["ice slide: new game", getNewGameRun()],
  ["ice slide: slide", getSlideRun()],
  ["ice slide: solution", getSolutionRun()],
];
