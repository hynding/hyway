import type { IsolationTreeLeaf } from "./IsolationTreeLeaf.js";
import type { IsolationTreeSplit } from "./IsolationTreeSplit.js";

/** A tree of random splits; samples that end up in a leaf after few splits are easy to isolate. */
export type IsolationTree = IsolationTreeLeaf | IsolationTreeSplit;
