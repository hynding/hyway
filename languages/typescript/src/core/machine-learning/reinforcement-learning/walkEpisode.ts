import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getWeightedIndex } from "../../data-structures/arrays/getWeightedIndex.js";
import type { DecisionProcess } from "./DecisionProcess.js";
import type { EpisodeLearner } from "./EpisodeLearner.js";

/** Lets the learner act from the start until the episode ends, learning from each step. */
export const walkEpisode = (
  process: DecisionProcess,
  learner: EpisodeLearner,
  { maxSteps, random }: { readonly maxSteps: number; readonly random: () => number },
): void => {
  let state = process.start;
  for (let step = 0; step < maxSteps; step++) {
    const action = learner.chooseAction(state);
    const outcomes = process.getOutcomes(state, action);
    const place = getWeightedIndex(
      outcomes.map(({ probability }) => probability),
      random,
    );
    if (place === null) throw new RangeError("an action must have a possible outcome");
    const { state: next, reward, isDone } = getRequiredItem(outcomes, place);
    learner.learn({ state, action, reward, next: isDone ? null : next });
    if (isDone) return;
    state = next;
  }
};
