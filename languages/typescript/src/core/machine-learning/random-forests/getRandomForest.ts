import { getBootstrapSample } from "../../data-structures/arrays/getBootstrapSample.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getDecisionTree } from "../decision-trees/getDecisionTree.js";
import { getDecisionTreeSettings } from "../decision-trees/getDecisionTreeSettings.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getFeatureCount } from "../getFeatureCount.js";
import type { TrainingSet } from "../decision-trees/TrainingSet.js";
import type { RandomForest } from "./RandomForest.js";
import type { RandomForestOptions } from "./RandomForestOptions.js";

const DEFAULT_TREE_COUNT = 100;

/**
 * A random forest: `treeCount` decision trees, each grown on a bootstrap sample of the training
 * set and trying a random subset of the features at each split. Trees are grown one after another,
 * each drawing its bootstrap sample from `random` before it grows.
 */
export const getRandomForest = <Label>(
  trainingSet: TrainingSet<Label>,
  options: RandomForestOptions = {},
  random: () => number = Math.random,
): RandomForest<Label> => {
  const featureCount = getFeatureCount(trainingSet.samples);
  if (trainingSet.labels.length !== trainingSet.samples.length) {
    throw new RangeError("samples and labels must have the same length");
  }
  const treeCount = options.treeCount ?? DEFAULT_TREE_COUNT;
  const sampleSize = options.sampleSize ?? trainingSet.samples.length;
  assertWholeNumber(treeCount, 1, "tree count");
  assertWholeNumber(sampleSize, 1, "sample size");
  const treeOptions = getDecisionTreeSettings(
    {
      ...options,
      featureCount: options.featureCount ?? Math.max(1, Math.floor(Math.sqrt(featureCount))),
    },
    featureCount,
  );
  const indices = trainingSet.samples.map((_, index) => index);
  const trees = Array.from({ length: treeCount }, () => {
    const picked = getBootstrapSample(indices, sampleSize, random);
    const bootstrapSet: TrainingSet<Label> = {
      samples: picked.map((index) => getRequiredItem(trainingSet.samples, index)),
      labels: picked.map((index) => getRequiredItem(trainingSet.labels, index)),
    };
    return getDecisionTree(bootstrapSet, treeOptions, random);
  });
  return { trees };
};
