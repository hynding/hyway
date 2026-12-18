import type { DecisionTree } from "../decision-trees/DecisionTree.js";

/** Decision trees grown on bootstrap samples of one training set; they vote on each prediction. */
export interface RandomForest<Label> {
  readonly trees: readonly DecisionTree<Label>[];
}
