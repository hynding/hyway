/** A node's samples being handed from above a threshold to below it, from the lowest value up. */
export interface SplitSweep {
  /** Hands one more sample, by its index in the training set, to the lower side. */
  readonly moveBelow: (index: number) => void;
  /** How mixed the two sides are now, each counted by its share of the samples. */
  readonly getImpurity: () => number;
}
