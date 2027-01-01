import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getSortedItems } from "../../data-structures/arrays/getSortedItems.js";
import type { SplitCriterion } from "./SplitCriterion.js";

/** What there is to split. */
interface Node {
  readonly samples: readonly (readonly number[])[];
  /** The places in `samples` of the node's own. */
  readonly indices: readonly number[];
  /** The features to try, in order. */
  readonly features: readonly number[];
}

interface Split {
  readonly feature: number;
  readonly threshold: number;
  readonly impurity: number;
}

/**
 * The split of the node that leaves the lowest impurity, trying each midpoint between neighbouring
 * distinct values. The first best split found wins a tie. Null when no feature has two distinct
 * values. Sorts once per feature, then goes through the samples once.
 */
export const getBestSplit = (
  { samples, indices, features }: Node,
  criterion: SplitCriterion<unknown>,
): Split | null => {
  let best: Split | null = null;
  for (const feature of features) {
    const getValue = (index: number): number =>
      getRequiredItem(getRequiredItem(samples, index), feature);
    const sweep = criterion.startSweep(indices);
    let previous = Infinity;
    for (const index of getSortedItems(indices, getValue)) {
      const value = getValue(index);
      const impurity = previous < value ? sweep.getImpurity() : Infinity;
      if (impurity < (best?.impurity ?? Infinity)) {
        best = { feature, threshold: (previous + value) / 2, impurity };
      }
      sweep.moveBelow(index);
      previous = value;
    }
  }
  return best;
};
