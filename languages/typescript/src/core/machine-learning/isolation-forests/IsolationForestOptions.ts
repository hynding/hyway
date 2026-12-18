/** How many isolation trees to grow and how. Every option is optional; the defaults are listed on each. */
export interface IsolationForestOptions {
  /** Trees in the forest. Default 100. */
  readonly treeCount?: number;
  /** Samples each tree is grown on, at most as many as there are. Default 256. */
  readonly sampleSize?: number;
  /** Most splits from the root to a leaf. Default: log2 of the sample size, rounded up. */
  readonly maxDepth?: number;
}
