import type { IsolationTree } from "./IsolationTree.js";

/** Isolation trees grown on random subsets of `sampleSize` samples; they score how unusual a sample is. */
export interface IsolationForest {
  readonly trees: readonly IsolationTree[];
  readonly sampleSize: number;
}
