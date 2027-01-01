import { getTrainingFeatureCount } from "../getTrainingFeatureCount.js";
import type { TrainingSet } from "../TrainingSet.js";
import type { DecisionTree } from "./DecisionTree.js";
import type { DecisionTreeOptions } from "./DecisionTreeOptions.js";
import { getDecisionTreeSettings } from "./getDecisionTreeSettings.js";
import { getGrownTree } from "./getGrownTree.js";
import { getVarianceCriterion } from "./getVarianceCriterion.js";

/**
 * A tree that predicts a number: each split leaves the numbers on its two sides as close together as
 * can be, and a leaf has the mean of its own. Otherwise it grows as `getDecisionTree` does.
 */
export const getRegressionTree = (
  trainingSet: TrainingSet<number>,
  options: DecisionTreeOptions = {},
  random: () => number = Math.random,
): DecisionTree<number> => {
  const settings = getDecisionTreeSettings(options, getTrainingFeatureCount(trainingSet));
  const { samples, labels } = trainingSet;
  return getGrownTree({ samples, criterion: getVarianceCriterion(labels), settings }, random);
};
