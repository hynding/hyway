import { getSeededRandom } from "hyway/core";

import * as runner from "../../../../games/runner/typescript/src/index.ts";

const SEED = 1;
/** Ticks between two actions, so that the player keeps jumping, sliding, shooting and kicking. */
const ACTION_INTERVAL = 10;
const ACTIONS = ["jump", "shoot", "slide", "kick"];

/** A game played from its start until something hits the player, over and over. */
const getTickRun = () => {
  const random = getSeededRandom(SEED);
  return () => {
    let game = runner.start(runner.newGame(runner.DEFAULT_OPTIONS));
    let ticks = 0;
    while (game.status === "playing") {
      if (ticks % ACTION_INTERVAL === 0) {
        const turn = ticks / ACTION_INTERVAL;
        game = runner.act(game, ACTIONS[turn % ACTIONS.length]).state;
      }
      game = runner.tick(game, random).state;
      ticks++;
    }
    return ticks;
  };
};

export const runnerRuns = [["runner: tick", getTickRun()]];
