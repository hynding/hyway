import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getSoftmax } from "../../math/statistics/getSoftmax.js";
import type { NaiveBayesClass } from "./NaiveBayesClass.js";

/** The logarithm of how likely the sample is in the class, all but what every class has in common. */
const getLogLikelihood = (
  { share, means, variances }: NaiveBayesClass<unknown>,
  sample: readonly number[],
): number => {
  if (sample.length !== means.length) {
    throw new RangeError("sample must have as many features as the training set");
  }
  return sample.reduce((sum, value, feature) => {
    const variance = getRequiredItem(variances, feature);
    const distance = value - getRequiredItem(means, feature);
    return sum - (Math.log(variance) + distance ** 2 / variance) / 2;
  }, Math.log(share));
};

/** How likely each class is for the sample, in the order of the classes. */
export const getNaiveBayesProbabilities = (
  classes: readonly NaiveBayesClass<unknown>[],
  sample: readonly number[],
): number[] => getSoftmax(classes.map((known) => getLogLikelihood(known, sample)));
