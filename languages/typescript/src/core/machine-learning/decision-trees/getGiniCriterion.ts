import { getHighestIndex } from "../../data-structures/arrays/getHighestIndex.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getGiniSweep } from "./getGiniSweep.js";
import { getShareImpurity } from "./getShareImpurity.js";
import type { SplitCriterion } from "./SplitCriterion.js";

/**
 * Splits that leave labels as unmixed as can be (Gini impurity), each sample counting for its
 * weight. A leaf has the label that weighs most, the first to appear in it of equals.
 */
export const getGiniCriterion = <Label>(
  labels: readonly Label[],
  weights: readonly number[],
): SplitCriterion<Label> => {
  const getSample = (index: number): { label: Label; weight: number } => ({
    label: getRequiredItem(labels, index),
    weight: getRequiredItem(weights, index),
  });
  /** The weight of each label among the samples, in order of first appearance. */
  const getTallies = (indices: readonly number[]): Map<Label, number> => {
    const tallies = new Map<Label, number>();
    for (const index of indices) {
      const { label, weight } = getSample(index);
      tallies.set(label, (tallies.get(label) ?? 0) + weight);
    }
    return tallies;
  };

  return {
    getLabel: (indices) => {
      const tallies = getTallies(indices);
      const heaviest = getHighestIndex([...tallies.values()]) ?? 0;
      return getRequiredItem([...tallies.keys()], heaviest);
    },
    getImpurity: (indices) => {
      const amounts = [...getTallies(indices).values()];
      // One label is unmixed, whatever rounding makes of its share.
      if (amounts.length === 1) return 0;
      return getShareImpurity(
        amounts,
        amounts.reduce((sum, amount) => sum + amount, 0),
      );
    },
    startSweep: (indices) => getGiniSweep(getTallies(indices), getSample),
  };
};
