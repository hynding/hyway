import type { DecisionTree } from "../decision-trees/DecisionTree.js";

/** Trees that each put right a share of what those before them got wrong. */
export interface GradientBoosting {
  /** What is predicted before any tree: the mean of the training set's labels. */
  readonly base: number;
  /** The share of each tree's correction that counts. */
  readonly learningRate: number;
  readonly trees: readonly DecisionTree<number>[];
}
