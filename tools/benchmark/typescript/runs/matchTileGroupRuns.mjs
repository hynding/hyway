import { getSeededRandom } from "hyway/core";

import * as matchTileGroup from "../../../../games/match-tile-group/typescript/src/index.ts";

const SEED = 1;
/** One board of the default size for both languages. */
const ROWS = [
  [3, 0, 3, 5, 5, 1, 3, 4],
  [2, 5, 2, 2, 0, 2, 1, 0],
  [2, 0, 2, 4, 1, 1, 0, 2],
  [3, 4, 1, 1, 4, 3, 4, 1],
  [4, 2, 4, 5, 1, 4, 0, 1],
  [2, 1, 0, 4, 3, 0, 1, 0],
  [3, 5, 1, 5, 4, 2, 1, 4],
  [5, 5, 3, 5, 5, 4, 0, 0],
];
const SIZE = ROWS.length;
/** A swap that lines up a match on `ROWS`. */
const PAIR = { one: { x: 0, y: 1 }, other: { x: 1, y: 1 } };

const { DEFAULT_OPTIONS } = matchTileGroup;

/** No two tiles of a kind are next to each other or one apart, so that no swap lines them up. */
const getStuckRows = () =>
  Array.from({ length: SIZE }, (_, y) =>
    Array.from({ length: SIZE }, (__, x) => (x + 2 * y) % DEFAULT_OPTIONS.tileKinds),
  );

const getNewGameRun = () => {
  const random = getSeededRandom(SEED);
  return () => {
    matchTileGroup.newGame(DEFAULT_OPTIONS, random);
    return 1;
  };
};

/** The same swap each time, with whatever its refills line up. */
const getSwapRun = () => {
  const random = getSeededRandom(SEED);
  const game = matchTileGroup.fromRows(ROWS, DEFAULT_OPTIONS, random);
  return () => {
    matchTileGroup.swap(game, PAIR, random);
    return 1;
  };
};

/** A board on which every swap has to be tried. */
const getCanSwapRun = () => {
  const game = matchTileGroup.fromRows(getStuckRows(), DEFAULT_OPTIONS, getSeededRandom(SEED));
  return () => {
    matchTileGroup.canSwap(game);
    return 1;
  };
};

export const matchTileGroupRuns = [
  ["match tile group: new game", getNewGameRun()],
  ["match tile group: swap", getSwapRun()],
  ["match tile group: can swap, stuck", getCanSwapRun()],
];
