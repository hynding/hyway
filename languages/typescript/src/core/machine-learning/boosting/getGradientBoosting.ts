import { assertPositive } from "../../assertions/assertPositive.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getMean } from "../../math/statistics/getMean.js";
import type { DecisionTree } from "../decision-trees/DecisionTree.js";
import { getDecisionTreePrediction } from "../decision-trees/getDecisionTreePrediction.js";
import { getRegressionTree } from "../decision-trees/getRegressionTree.js";
import { getTrainingFeatureCount } from "../getTrainingFeatureCount.js";
import type { TrainingSet } from "../TrainingSet.js";
import type { GradientBoosting } from "./GradientBoosting.js";
import type { GradientBoostingOptions } from "./GradientBoostingOptions.js";

const DEFAULT_OPTIONS: Required<GradientBoostingOptions> = {
  treeCount: 100,
  learningRate: 0.1,
  maxDepth: 3,
  minSamplesSplit: 2,
};

/**
 * Gradient boosting for numbers, with squared error: starts from the mean and grows small regression
 * trees one after another, each on what is still wrong.
 */
export const getGradientBoosting = (
  trainingSet: TrainingSet<number>,
  options: GradientBoostingOptions = {},
): GradientBoosting => {
  getTrainingFeatureCount(trainingSet);
  const { treeCount, learningRate, ...treeOptions } = { ...DEFAULT_OPTIONS, ...options };
  assertWholeNumber(treeCount, 1, "tree count");
  assertPositive(learningRate, "learning rate");
  const { samples } = trainingSet;
  const base = getMean(trainingSet.labels);
  const trees: DecisionTree<number>[] = [];
  let errors = trainingSet.labels.map((label) => label - base);
  while (trees.length < treeCount) {
    const tree = getRegressionTree({ samples, labels: errors }, treeOptions);
    trees.push(tree);
    errors = errors.map(
      (error, index) =>
        error - learningRate * getDecisionTreePrediction(tree, getRequiredItem(samples, index)),
    );
  }
  return { base, learningRate, trees };
};
