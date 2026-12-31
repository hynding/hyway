import { getSeededRandom } from "hyway/core";

import * as innerCircle from "../../../../games/inner-circle/typescript/src/index.ts";

const SEED = 1;
/** Every ball the arena takes, all of them there from the start. */
const OPTIONS = { ...innerCircle.DEFAULT_OPTIONS, startingBalls: 10 };

/** A game whose player chases each spot until a ball touches it, over and over. */
const getTickRun = () => {
  const random = getSeededRandom(SEED);
  return () => {
    let game = innerCircle.newGame(OPTIONS, random).state;
    let ticks = 0;
    do {
      game = innerCircle.headTo(game, game.spot);
      game = innerCircle.tick(game, random).state;
      ticks++;
    } while (game.status === "playing");
    return ticks;
  };
};

export const innerCircleRuns = [["inner circle: tick, 10 balls", getTickRun()]];
