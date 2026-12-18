import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getGiniImpurity } from "./getGiniImpurity.js";
import type { TrainingSet } from "./TrainingSet.js";

/**
 * The split of the samples at `indices` with the lowest weighted Gini impurity, trying each of
 * `features` in order and each midpoint between neighbouring distinct values. The first best split
 * found wins a tie. Null when no feature has two distinct values.
 */
export const getBestSplit = <Label>(
  trainingSet: TrainingSet<Label>,
  indices: readonly number[],
  features: readonly number[],
): { feature: number; threshold: number; impurity: number } | null => {
  let best: { feature: number; threshold: number; impurity: number } | null = null;
  for (const feature of features) {
    const values = indices.map((index) =>
      getRequiredItem(getRequiredItem(trainingSet.samples, index), feature),
    );
    const distinct = [...new Set(values)].sort((a, b) => a - b);
    for (let step = 1; step < distinct.length; step++) {
      const threshold = (getRequiredItem(distinct, step - 1) + getRequiredItem(distinct, step)) / 2;
      const impurity = getSplitImpurity(
        trainingSet.labels,
        indices,
        (position) => getRequiredItem(values, position) <= threshold,
      );
      if (best === null || impurity < best.impurity) {
        best = { feature, threshold, impurity };
      }
    }
  }
  return best;
};

/** Weighted Gini impurity of the two sides that `isAtOrBelow` (given a position in `indices`) splits. */
const getSplitImpurity = (
  labels: readonly unknown[],
  indices: readonly number[],
  isAtOrBelow: (position: number) => boolean,
): number => {
  const atOrBelow: unknown[] = [];
  const above: unknown[] = [];
  indices.forEach((index, position) => {
    (isAtOrBelow(position) ? atOrBelow : above).push(getRequiredItem(labels, index));
  });
  return (
    (atOrBelow.length * getGiniImpurity(atOrBelow) + above.length * getGiniImpurity(above)) /
    indices.length
  );
};
