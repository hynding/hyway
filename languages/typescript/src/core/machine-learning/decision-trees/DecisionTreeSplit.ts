import type { DecisionTree } from "./DecisionTree.js";

/** A decision tree node that sends a sample down `atOrBelow` when its `feature` is at most `threshold`, else down `above`. */
export interface DecisionTreeSplit<Label> {
  readonly kind: "split";
  readonly feature: number;
  readonly threshold: number;
  readonly atOrBelow: DecisionTree<Label>;
  readonly above: DecisionTree<Label>;
}
