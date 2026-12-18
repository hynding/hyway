import { getAveragePathLength } from "./getAveragePathLength.js";
import type { IsolationTree } from "./IsolationTree.js";

/**
 * Splits from the root to the leaf the sample lands in, plus the average path length of that
 * leaf's size; throws a RangeError when a split's feature is missing from the sample.
 */
export const getPathLength = (tree: IsolationTree, sample: readonly number[]): number => {
  let node = tree;
  let depth = 0;
  while (node.kind === "split") {
    const value = sample[node.feature];
    if (value === undefined) {
      throw new RangeError("sample has too few features");
    }
    node = value <= node.threshold ? node.atOrBelow : node.above;
    depth++;
  }
  return depth + getAveragePathLength(node.size);
};
