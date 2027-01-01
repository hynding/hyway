import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getMean } from "../../math/statistics/getMean.js";
import type { DecisionTree } from "../decision-trees/DecisionTree.js";
import { getDecisionTreePrediction } from "../decision-trees/getDecisionTreePrediction.js";
import { getDecisionTreeSettings } from "../decision-trees/getDecisionTreeSettings.js";
import { getGiniCriterion } from "../decision-trees/getGiniCriterion.js";
import { getGrownTree } from "../decision-trees/getGrownTree.js";
import { getLabelIndices } from "../getLabelIndices.js";
import { getTrainingFeatureCount } from "../getTrainingFeatureCount.js";
import type { TrainingSet } from "../TrainingSet.js";
import type { AdaBoost } from "./AdaBoost.js";
import type { AdaBoostOptions } from "./AdaBoostOptions.js";

const DEFAULT_TREE_COUNT = 50;
/** A tree that is never wrong counts as wrong this often, so that its say stays a number. */
const LEAST_ERROR = 1e-10;

/**
 * AdaBoost (SAMME, for two labels or more): grows small trees one after another, each minding most
 * the samples that those before it got wrong. Stops early at a tree that is never wrong, or is no
 * better than a guess.
 */
export const getAdaBoost = <Label>(
  trainingSet: TrainingSet<Label>,
  { treeCount = DEFAULT_TREE_COUNT, maxDepth = 1 }: AdaBoostOptions = {},
): AdaBoost<Label> => {
  const settings = getDecisionTreeSettings({ maxDepth }, getTrainingFeatureCount(trainingSet));
  assertWholeNumber(treeCount, 1, "tree count");
  const { samples, labels } = trainingSet;
  const labelCount = getLabelIndices(labels).distinct.length;
  const voters: { tree: DecisionTree<Label>; say: number }[] = [];
  // The weights add up to the number of samples, so that they start out whole.
  let weights = labels.map(() => 1);
  while (voters.length < treeCount) {
    const criterion = getGiniCriterion(labels, weights);
    // Every feature is tried at each split, so nothing is drawn.
    const tree = getGrownTree({ samples, criterion, settings }, () => 0);
    const mistakes = weights.map((weight, index) =>
      getDecisionTreePrediction(tree, getRequiredItem(samples, index)) === labels[index]
        ? 0
        : weight,
    );
    const error = getMean(mistakes);
    const isGuess = error >= 1 - 1 / labelCount;
    if (isGuess && voters.length > 0) break;
    const odds = ((labelCount - 1) * (1 - error)) / Math.max(error, LEAST_ERROR);
    voters.push({ tree, say: isGuess ? 1 : Math.log(odds) });
    if (isGuess || error <= LEAST_ERROR) break;
    const raised = weights.map((weight, index) =>
      getRequiredItem(mistakes, index) > 0 ? weight * odds : weight,
    );
    const mean = getMean(raised);
    weights = raised.map((weight) => weight / mean);
  }
  return { voters };
};
