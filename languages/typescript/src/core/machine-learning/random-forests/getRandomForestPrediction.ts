import { getMostFrequentIndex } from "../../data-structures/arrays/getMostFrequentIndex.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getRandomForestVotes } from "./getRandomForestVotes.js";
import type { RandomForest } from "./RandomForest.js";

/** The label most trees vote for; a tie goes to the tied label the earliest tree voted for. */
export const getRandomForestPrediction = <Label>(
  forest: RandomForest<Label>,
  sample: readonly number[],
): Label => {
  const votes = getRandomForestVotes(forest, sample);
  // A forest always has at least one tree, so there is always a vote.
  return getRequiredItem(votes, getMostFrequentIndex(votes) ?? 0);
};
