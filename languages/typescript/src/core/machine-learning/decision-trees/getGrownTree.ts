import { getRandomSubset } from "../../data-structures/arrays/getRandomSubset.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { DecisionTree } from "./DecisionTree.js";
import type { DecisionTreeOptions } from "./DecisionTreeOptions.js";
import { getBestSplit } from "./getBestSplit.js";
import type { SplitCriterion } from "./SplitCriterion.js";

/** Everything a node needs to decide whether and where to split. */
interface Growth<Label> {
  readonly samples: readonly (readonly number[])[];
  readonly criterion: SplitCriterion<Label>;
  readonly settings: Required<DecisionTreeOptions>;
}

/** The features one split tries: all of them in order, or a random subset sorted ascending. */
const getSplitFeatures = (
  totalFeatures: number,
  featureCount: number,
  random: () => number,
): readonly number[] => {
  const features = Array.from({ length: totalFeatures }, (_, feature) => feature);
  return featureCount === totalFeatures
    ? features
    : getRandomSubset(features, featureCount, random).sort((a, b) => a - b);
};

/**
 * A tree grown on the samples by what the criterion says. A node becomes a leaf when its samples are
 * alike, at `maxDepth`, below `minSamplesSplit` samples, or when no split leaves them less mixed.
 * Children grow at-or-below first.
 */
export const getGrownTree = <Label>(
  { samples, criterion, settings }: Growth<Label>,
  random: () => number,
): DecisionTree<Label> => {
  const totalFeatures = getRequiredItem(samples, 0).length;
  const grow = (indices: readonly number[], depth: number): DecisionTree<Label> => {
    const getLeaf = (): DecisionTree<Label> => ({
      kind: "leaf",
      label: criterion.getLabel(indices),
    });
    if (depth >= settings.maxDepth || indices.length < settings.minSamplesSplit) return getLeaf();
    const impurity = criterion.getImpurity(indices);
    if (impurity === 0) return getLeaf();
    const features = getSplitFeatures(totalFeatures, settings.featureCount, random);
    const split = getBestSplit({ samples, indices, features }, criterion);
    if (split === null || split.impurity >= impurity) return getLeaf();
    const { feature, threshold } = split;
    const isAtOrBelow = (index: number): boolean =>
      getRequiredItem(getRequiredItem(samples, index), feature) <= threshold;
    return {
      kind: "split",
      feature,
      threshold,
      atOrBelow: grow(indices.filter(isAtOrBelow), depth + 1),
      above: grow(
        indices.filter((index) => !isAtOrBelow(index)),
        depth + 1,
      ),
    };
  };
  return grow([...samples.keys()], 0);
};
