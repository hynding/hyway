import { getSeededRandom } from "hyway/core";

import * as queueSort from "../../../../games/queue-sort/typescript/src/index.ts";

const SEED = 1;
/** One deal of the default size for both languages. */
const BOARD = {
  queues: [
    [3, 5, 5, 3],
    [2, 3, 6, 1],
    [5, 1, 2, 1],
    [4, 6, 4, 2],
    [4, 6, 2, 5],
    [6, 3, 1, 4],
    [],
    [],
  ],
  queueSize: 4,
};
const FIRST_EMPTY = 6;

const getNewGameRun = () => {
  const random = getSeededRandom(SEED);
  return () => {
    queueSort.newGame(queueSort.DEFAULT_OPTIONS, random);
    return 1;
  };
};

/** A pour into an empty queue, and the same one taken back. */
const getPourRun = () => {
  let game = queueSort.fromBoard(BOARD);
  return () => {
    game = queueSort.pour(game, 0, FIRST_EMPTY).state;
    game = queueSort.undo(game).state;
    return 2;
  };
};

const getSolutionRun = () => {
  const game = queueSort.fromBoard(BOARD);
  return () => {
    queueSort.getSolution(game);
    return 1;
  };
};

export const queueSortRuns = [
  ["queue sort: new game", getNewGameRun()],
  ["queue sort: pour, undo", getPourRun()],
  ["queue sort: solution", getSolutionRun()],
];
