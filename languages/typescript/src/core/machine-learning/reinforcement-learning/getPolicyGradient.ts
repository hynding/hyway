import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { DecisionProcess } from "./DecisionProcess.js";
import type { EpisodeOptions } from "./EpisodeOptions.js";
import type { EpisodeStep } from "./EpisodeStep.js";
import { getEpisodeSettings } from "./getEpisodeSettings.js";
import { getPreferredAction } from "./getPreferredAction.js";
import { getRaisedPreferences } from "./getRaisedPreferences.js";
import { walkEpisode } from "./walkEpisode.js";

/**
 * A policy gradient method (REINFORCE): after each episode, prefers the actions taken in it by how
 * much reward came after them. Gives a row of preferences per state; `getSoftmax` of a row gives the
 * chances to act by.
 */
export const getPolicyGradient = (
  process: DecisionProcess,
  options: EpisodeOptions = {},
  random: () => number = Math.random,
): number[][] => {
  const { episodeCount, maxSteps, discount, learningRate } = getEpisodeSettings(options);
  const rows = Array.from({ length: process.stateCount }, () =>
    Array.from({ length: process.actionCount }, () => 0),
  );
  for (let episode = 0; episode < episodeCount; episode++) {
    const steps: EpisodeStep[] = [];
    const learner = {
      chooseAction: (state: number): number =>
        getPreferredAction(getRequiredItem(rows, state), random),
      learn: (step: EpisodeStep): void => void steps.push(step),
    };
    walkEpisode(process, learner, { maxSteps, random });
    let later = 0;
    for (const { state, action, reward } of steps.reverse()) {
      later = reward + discount * later;
      const row = getRequiredItem(rows, state);
      rows[state] = getRaisedPreferences(row, action, learningRate * later);
    }
  }
  return rows;
};
