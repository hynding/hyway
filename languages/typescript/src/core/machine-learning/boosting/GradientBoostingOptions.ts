/** How gradient boosting grows its trees. Every option is optional. */
export interface GradientBoostingOptions {
  /** Default 100. */
  readonly treeCount?: number;
  /** The share of each tree's correction that counts, above 0. Default 0.1. */
  readonly learningRate?: number;
  /** Splits from the root of a tree to a leaf. Default 3. */
  readonly maxDepth?: number;
  /** Fewest samples a node needs before it may split. Default 2. */
  readonly minSamplesSplit?: number;
}
