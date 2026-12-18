/** How far a decision tree grows. Every option is optional; the defaults are listed on each. */
export interface DecisionTreeOptions {
  /** Most splits from the root to a leaf. Default 10. */
  readonly maxDepth?: number;
  /** Fewest samples a node needs before it may split. Default 2. */
  readonly minSamplesSplit?: number;
  /** Features drawn at random for each split; every feature when left out. */
  readonly featureCount?: number;
}
