import { getSeededRandom } from "hyway/core";

import * as game2048 from "../../../../games/2048/typescript/src/index.ts";

const SEED = 1;
const DIRECTIONS = ["up", "right", "down", "left"];
/** A board halfway through a game, on which every direction moves something. */
const BOARD = [
  [2, 64, 4, 4],
  [4, 2, 32, 2],
  [0, 4, 4, 8],
  [0, 0, 8, 4],
];

/** One turn each way, every time from the same board. */
const getMoveRun = () => {
  const random = getSeededRandom(SEED);
  const game = game2048.fromBoard(BOARD, game2048.DEFAULT_OPTIONS);
  return () => {
    for (const direction of DIRECTIONS) game2048.move(game, direction, random);
    return DIRECTIONS.length;
  };
};

export const game2048Runs = [["2048: move", getMoveRun()]];
