import type { DecisionTree } from "./DecisionTree.js";

/** The label the tree predicts for the sample; throws a RangeError when a split's feature is missing from it. */
export const getDecisionTreePrediction = <Label>(
  tree: DecisionTree<Label>,
  sample: readonly number[],
): Label => {
  let node = tree;
  while (node.kind === "split") {
    const value = sample[node.feature];
    if (value === undefined) {
      throw new RangeError("sample has too few features");
    }
    node = value <= node.threshold ? node.atOrBelow : node.above;
  }
  return node.label;
};
