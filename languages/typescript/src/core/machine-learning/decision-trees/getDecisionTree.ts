import { getTrainingFeatureCount } from "../getTrainingFeatureCount.js";
import type { TrainingSet } from "../TrainingSet.js";
import type { DecisionTree } from "./DecisionTree.js";
import type { DecisionTreeOptions } from "./DecisionTreeOptions.js";
import { getDecisionTreeSettings } from "./getDecisionTreeSettings.js";
import { getGiniCriterion } from "./getGiniCriterion.js";
import { getGrownTree } from "./getGrownTree.js";

/**
 * A classification tree grown on the training set (CART with Gini impurity). Each split tries
 * `featureCount` features drawn with `random` (all of them by default, which draws nothing); a node
 * becomes a leaf with its most frequent label when it is pure, at `maxDepth`, below
 * `minSamplesSplit` samples, or when no split lowers its impurity. Children grow at-or-below first.
 */
export const getDecisionTree = <Label>(
  trainingSet: TrainingSet<Label>,
  options: DecisionTreeOptions = {},
  random: () => number = Math.random,
): DecisionTree<Label> => {
  const settings = getDecisionTreeSettings(options, getTrainingFeatureCount(trainingSet));
  const { samples, labels } = trainingSet;
  const weights = labels.map(() => 1);
  return getGrownTree({ samples, criterion: getGiniCriterion(labels, weights), settings }, random);
};
