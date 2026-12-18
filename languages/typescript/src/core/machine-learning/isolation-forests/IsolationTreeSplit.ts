import type { IsolationTree } from "./IsolationTree.js";

/** An isolation tree node that sends a sample down `atOrBelow` when its `feature` is at most `threshold`, else down `above`. */
export interface IsolationTreeSplit {
  readonly kind: "split";
  readonly feature: number;
  readonly threshold: number;
  readonly atOrBelow: IsolationTree;
  readonly above: IsolationTree;
}
