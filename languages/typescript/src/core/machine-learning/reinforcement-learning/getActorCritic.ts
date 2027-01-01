import { assertPositive } from "../../assertions/assertPositive.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { ActorCritic } from "./ActorCritic.js";
import type { ActorCriticOptions } from "./ActorCriticOptions.js";
import type { DecisionProcess } from "./DecisionProcess.js";
import type { EpisodeLearner } from "./EpisodeLearner.js";
import { getEpisodeSettings } from "./getEpisodeSettings.js";
import { getPreferredAction } from "./getPreferredAction.js";
import { getRaisedPreferences } from "./getRaisedPreferences.js";
import { walkEpisode } from "./walkEpisode.js";

const DEFAULT_CRITIC_LEARNING_RATE = 0.1;

/**
 * Actor–critic: a critic learns what to expect from each state, and after every step the actor
 * prefers what turned out better than the critic expected. It need not wait for an episode's end.
 */
export const getActorCritic = (
  process: DecisionProcess,
  { criticLearningRate = DEFAULT_CRITIC_LEARNING_RATE, ...options }: ActorCriticOptions = {},
  random: () => number = Math.random,
): ActorCritic => {
  const { episodeCount, maxSteps, discount, learningRate } = getEpisodeSettings(options);
  assertPositive(criticLearningRate, "critic learning rate");
  const { stateCount, actionCount } = process;
  const values = Array.from({ length: stateCount }, () => 0);
  const preferences = values.map(() => Array.from({ length: actionCount }, () => 0));
  const learner: EpisodeLearner = {
    chooseAction: (state) => getPreferredAction(getRequiredItem(preferences, state), random),
    learn: ({ state, action, reward, next }) => {
      const later = next === null ? 0 : discount * getRequiredItem(values, next);
      const value = getRequiredItem(values, state);
      const surprise = reward + later - value;
      values[state] = value + criticLearningRate * surprise;
      const row = getRequiredItem(preferences, state);
      preferences[state] = getRaisedPreferences(row, action, learningRate * surprise);
    },
  };
  for (let episode = 0; episode < episodeCount; episode++) {
    walkEpisode(process, learner, { maxSteps, random });
  }
  return { preferences, values };
};
