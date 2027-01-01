import { getRandomItem } from "../../data-structures/arrays/getRandomItem.js";
import { getRandomSubset } from "../../data-structures/arrays/getRandomSubset.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getFeatureCount } from "../getFeatureCount.js";
import type { IsolationForest } from "./IsolationForest.js";
import type { IsolationForestOptions } from "./IsolationForestOptions.js";
import type { IsolationTree } from "./IsolationTree.js";

const DEFAULT_TREE_COUNT = 100;
const DEFAULT_SAMPLE_SIZE = 256;

/** Everything a node needs to decide whether and where to split. */
interface Growth {
  readonly samples: readonly (readonly number[])[];
  readonly features: readonly number[];
  readonly maxDepth: number;
  readonly random: () => number;
}

/**
 * An isolation forest: `treeCount` trees, each grown on a random subset of the samples (drawn
 * without replacement) by splitting on a random feature at a random value between its smallest and
 * largest, until a node holds one sample, its samples are all alike, or it reaches `maxDepth`.
 * Children grow at-or-below first.
 */
export const getIsolationForest = (
  samples: readonly (readonly number[])[],
  options: IsolationForestOptions = {},
  random: () => number = Math.random,
): IsolationForest => {
  const featureCount = getFeatureCount(samples);
  const treeCount = options.treeCount ?? DEFAULT_TREE_COUNT;
  const requestedSize = options.sampleSize ?? DEFAULT_SAMPLE_SIZE;
  assertWholeNumber(treeCount, 1, "tree count");
  assertWholeNumber(requestedSize, 2, "sample size");
  if (samples.length < 2) {
    throw new RangeError("samples must have at least 2 items");
  }
  const sampleSize = Math.min(requestedSize, samples.length);
  const maxDepth = options.maxDepth ?? getCeilingLog2(sampleSize);
  assertWholeNumber(maxDepth, 0, "max depth");
  const growth: Growth = {
    samples,
    features: Array.from({ length: featureCount }, (_, feature) => feature),
    maxDepth,
    random,
  };
  const indices = samples.map((_, index) => index);
  const trees = Array.from({ length: treeCount }, () =>
    grow(growth, getRandomSubset(indices, sampleSize, random), 0),
  );
  return { trees, sampleSize };
};

/** The smallest depth whose power of two reaches `size`. */
const getCeilingLog2 = (size: number): number => {
  let depth = 0;
  while (2 ** depth < size) {
    depth++;
  }
  return depth;
};

/** The subtree for the samples at `indices`, `depth` splits below the root. */
const grow = (growth: Growth, indices: readonly number[], depth: number): IsolationTree => {
  const leaf: IsolationTree = { kind: "leaf", size: indices.length };
  if (depth >= growth.maxDepth || indices.length <= 1) {
    return leaf;
  }
  const rows = indices.map((index) => getRequiredItem(growth.samples, index));
  const ranges = growth.features.map((feature) => getRange(rows.map((row) => row[feature] ?? 0)));
  const spread = growth.features.filter((feature) => {
    const range = getRequiredItem(ranges, feature);
    return range.min < range.max;
  });
  const feature = getRandomItem(spread, growth.random);
  if (feature === null) {
    return leaf;
  }
  const { min, max } = getRequiredItem(ranges, feature);
  const threshold = min + growth.random() * (max - min);
  const isAtOrBelow = (position: number): boolean =>
    (getRequiredItem(rows, position)[feature] ?? 0) <= threshold;
  return {
    kind: "split",
    feature,
    threshold,
    atOrBelow: grow(
      growth,
      indices.filter((_, position) => isAtOrBelow(position)),
      depth + 1,
    ),
    above: grow(
      growth,
      indices.filter((_, position) => !isAtOrBelow(position)),
      depth + 1,
    ),
  };
};

/** Smallest and largest of values that are never empty here. */
const getRange = (values: readonly number[]): { min: number; max: number } => ({
  min: Math.min(...values),
  max: Math.max(...values),
});
