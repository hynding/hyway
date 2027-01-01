import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getMean } from "../../math/statistics/getMean.js";
import type { SplitCriterion } from "./SplitCriterion.js";

/** Splits that leave numbers as close together as can be (variance). A leaf has their mean. */
export const getVarianceCriterion = (labels: readonly number[]): SplitCriterion<number> => {
  const getLabels = (indices: readonly number[]): number[] =>
    indices.map((index) => getRequiredItem(labels, index));
  const getSquares = (indices: readonly number[], mean: number): number =>
    getLabels(indices).reduce((sum, label) => sum + (label - mean) ** 2, 0);

  return {
    getLabel: (indices) => getMean(getLabels(indices)),
    getImpurity: (indices) => {
      const own = getLabels(indices);
      // Rounding can put the mean of equal numbers beside them.
      if (own.every((label) => label === own[0])) return 0;
      return getSquares(indices, getMean(own)) / indices.length;
    },
    startSweep: (indices) => {
      const mean = getMean(getLabels(indices));
      const squares = getSquares(indices, mean);
      const count = indices.length;
      let countBelow = 0;
      let sumBelow = 0;
      return {
        moveBelow: (index) => {
          countBelow++;
          sumBelow += getRequiredItem(labels, index) - mean;
        },
        getImpurity: () => {
          // Measured from the mean, the two sides add up to 0, so one sum tells both.
          const apart = sumBelow ** 2 * (1 / countBelow + 1 / (count - countBelow));
          return Math.max(0, squares - apart) / count;
        },
      };
    },
  };
};
