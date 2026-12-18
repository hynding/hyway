import { getMostFrequentIndex } from "../../data-structures/arrays/getMostFrequentIndex.js";
import { getRandomSubset } from "../../data-structures/arrays/getRandomSubset.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getBestSplit } from "./getBestSplit.js";
import { getDecisionTreeSettings } from "./getDecisionTreeSettings.js";
import { getFeatureCount } from "../getFeatureCount.js";
import { getGiniImpurity } from "./getGiniImpurity.js";
import type { DecisionTree } from "./DecisionTree.js";
import type { DecisionTreeOptions } from "./DecisionTreeOptions.js";
import type { TrainingSet } from "./TrainingSet.js";

/** Everything a node needs to decide whether and where to split. */
interface Growth<Label> {
  readonly trainingSet: TrainingSet<Label>;
  readonly maxDepth: number;
  readonly minSamplesSplit: number;
  readonly features: readonly number[];
  readonly featureCount: number;
  readonly random: () => number;
}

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
  const totalFeatures = getFeatureCount(trainingSet.samples);
  if (trainingSet.labels.length !== trainingSet.samples.length) {
    throw new RangeError("samples and labels must have the same length");
  }
  const growth: Growth<Label> = {
    ...getDecisionTreeSettings(options, totalFeatures),
    trainingSet,
    features: Array.from({ length: totalFeatures }, (_, feature) => feature),
    random,
  };
  const indices = trainingSet.samples.map((_, index) => index);
  return grow(growth, indices, 0);
};

/** The subtree for the samples at `indices`, `depth` splits below the root. */
const grow = <Label>(
  growth: Growth<Label>,
  indices: readonly number[],
  depth: number,
): DecisionTree<Label> => {
  const labels = indices.map((index) => getRequiredItem(growth.trainingSet.labels, index));
  const leaf: DecisionTree<Label> = { kind: "leaf", label: getRequiredMajority(labels) };
  const impurity = getGiniImpurity(labels);
  if (depth >= growth.maxDepth || indices.length < growth.minSamplesSplit || impurity === 0) {
    return leaf;
  }
  const split = getBestSplit(growth.trainingSet, indices, getSplitFeatures(growth));
  if (split === null || split.impurity >= impurity) {
    return leaf;
  }
  const isAtOrBelow = (index: number): boolean =>
    getRequiredItem(getRequiredItem(growth.trainingSet.samples, index), split.feature) <=
    split.threshold;
  return {
    kind: "split",
    feature: split.feature,
    threshold: split.threshold,
    atOrBelow: grow(growth, indices.filter(isAtOrBelow), depth + 1),
    above: grow(
      growth,
      indices.filter((index) => !isAtOrBelow(index)),
      depth + 1,
    ),
  };
};

/** The features one split tries: all of them in order, or a random subset sorted ascending. */
const getSplitFeatures = <Label>(growth: Growth<Label>): readonly number[] =>
  growth.featureCount === growth.features.length
    ? growth.features
    : getRandomSubset(growth.features, growth.featureCount, growth.random).sort((a, b) => a - b);

/** The most frequent label; a node always holds at least one sample, so the index is never null. */
const getRequiredMajority = <Label>(labels: readonly Label[]): Label =>
  getRequiredItem(labels, getMostFrequentIndex(labels) ?? 0);
