import type { DecisionTree } from "../decision-trees/DecisionTree.js";

/** Small trees that vote, each with a say as large as it is often right. */
export interface AdaBoost<Label> {
  readonly voters: readonly { readonly tree: DecisionTree<Label>; readonly say: number }[];
}
