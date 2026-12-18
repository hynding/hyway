import { getDecisionTreePrediction } from "../decision-trees/getDecisionTreePrediction.js";
import type { RandomForest } from "./RandomForest.js";

/** Each tree's predicted label for the sample, in tree order. */
export const getRandomForestVotes = <Label>(
  forest: RandomForest<Label>,
  sample: readonly number[],
): Label[] => forest.trees.map((tree) => getDecisionTreePrediction(tree, sample));
