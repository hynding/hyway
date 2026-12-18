import type { DecisionTreeOptions } from "../decision-trees/DecisionTreeOptions.js";

/**
 * How many trees a random forest grows and how. Every option is optional; `featureCount` defaults
 * to the square root of the number of features (rounded down, at least 1) instead of all of them.
 */
export interface RandomForestOptions extends DecisionTreeOptions {
  /** Trees in the forest. Default 100. */
  readonly treeCount?: number;
  /** Samples in each tree's bootstrap sample. Default: as many as the training set has. */
  readonly sampleSize?: number;
}
