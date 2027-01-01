import { assertBetween } from "../../assertions/assertBetween.js";
import { getHighestIndex } from "../../data-structures/arrays/getHighestIndex.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getRandomInteger } from "../../math/random/getRandomInteger.js";
import type { DecisionProcess } from "./DecisionProcess.js";
import type { EpisodeLearner } from "./EpisodeLearner.js";
import { getEpisodeSettings } from "./getEpisodeSettings.js";
import type { QLearningOptions } from "./QLearningOptions.js";
import { walkEpisode } from "./walkEpisode.js";

const DEFAULT_EXPLORATION_RATE = 0.1;

/**
 * Q-learning: finds what each action is worth in each state by trying them, without knowing the
 * rules of the world. Gives a row per state, a number per action; `getBestActions` picks from it.
 */
export const getQLearning = (
  process: DecisionProcess,
  { explorationRate = DEFAULT_EXPLORATION_RATE, ...options }: QLearningOptions = {},
  random: () => number = Math.random,
): number[][] => {
  const { episodeCount, maxSteps, discount, learningRate } = getEpisodeSettings(options);
  assertBetween(explorationRate, [0, 1], "exploration rate");
  const { stateCount, actionCount } = process;
  const rows = Array.from({ length: stateCount }, () =>
    Array.from({ length: actionCount }, () => 0),
  );
  const learner: EpisodeLearner = {
    chooseAction: (state) =>
      random() < explorationRate
        ? getRandomInteger(0, actionCount - 1, random)
        : (getHighestIndex(getRequiredItem(rows, state)) ?? 0),
    learn: ({ state, action, reward, next }) => {
      const row = getRequiredItem(rows, state);
      const later = next === null ? 0 : discount * Math.max(...getRequiredItem(rows, next));
      const known = getRequiredItem(row, action);
      row[action] = known + learningRate * (reward + later - known);
    },
  };
  for (let episode = 0; episode < episodeCount; episode++) {
    walkEpisode(process, learner, { maxSteps, random });
  }
  return rows;
};
