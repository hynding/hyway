import { getSeededRandom } from "hyway/core";

import * as shepherd from "../../../../games/shepherd/typescript/src/index.ts";

const SEED = 1;

const getNewGameRun = () => {
  const random = getSeededRandom(SEED);
  return () => {
    shepherd.newGame(shepherd.DEFAULT_OPTIONS, random);
    return 1;
  };
};

/** The first round again and again: the shepherd grows both of its forests to answer. */
const getSortRun = () => {
  const random = getSeededRandom(SEED);
  const game = shepherd.newGame(shepherd.DEFAULT_OPTIONS, random);
  return () => {
    shepherd.sort(game, "left", random);
    return 1;
  };
};

export const shepherdRuns = [
  ["shepherd: new game", getNewGameRun()],
  ["shepherd: sort", getSortRun()],
];
