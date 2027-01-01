import type { SplitSweep } from "./SplitSweep.js";

/** What a tree grows by: what a leaf says, and how mixed the samples of a node are. */
export interface SplitCriterion<Label> {
  /** The label of a leaf that holds the samples at `indices`. */
  readonly getLabel: (indices: readonly number[]) => Label;
  /** How mixed the samples at `indices` are; 0 when they are all alike. */
  readonly getImpurity: (indices: readonly number[]) => number;
  /** A sweep over the samples at `indices`, which are all above the threshold at first. */
  readonly startSweep: (indices: readonly number[]) => SplitSweep;
}
