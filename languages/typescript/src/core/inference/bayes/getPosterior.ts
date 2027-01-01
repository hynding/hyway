import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getShares } from "../../math/statistics/getShares.js";

/**
 * Bayes' theorem: how likely each explanation is after seeing something, from how likely it was
 * before and how likely it makes what was seen. Null when none of them can explain it. What comes
 * out is what to go in with when more is seen.
 */
export const getPosterior = (
  priors: readonly number[],
  likelihoods: readonly number[],
): number[] | null => {
  if (priors.length !== likelihoods.length) {
    throw new RangeError("there must be a likelihood for each prior");
  }
  return getShares(priors.map((prior, place) => prior * getRequiredItem(likelihoods, place)));
};
