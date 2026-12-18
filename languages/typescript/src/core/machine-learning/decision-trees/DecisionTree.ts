import type { DecisionTreeLeaf } from "./DecisionTreeLeaf.js";
import type { DecisionTreeSplit } from "./DecisionTreeSplit.js";

/** A classification tree: splits on one feature at a time until a leaf names the label. */
export type DecisionTree<Label> = DecisionTreeLeaf<Label> | DecisionTreeSplit<Label>;
