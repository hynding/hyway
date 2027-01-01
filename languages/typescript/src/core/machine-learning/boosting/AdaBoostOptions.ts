/** How AdaBoost grows its trees. Every option is optional. */
export interface AdaBoostOptions {
  /** The most trees to grow. Default 50. */
  readonly treeCount?: number;
  /** Splits from the root of a tree to a leaf. Default 1. */
  readonly maxDepth?: number;
}
