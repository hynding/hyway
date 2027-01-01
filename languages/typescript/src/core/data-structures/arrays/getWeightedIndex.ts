/**
 * An index picked at random, as likely as its share of all the weights, with one random number.
 * Null when no weight is above 0. Throws a RangeError when a weight is below 0 or not a number.
 */
export const getWeightedIndex = (
  weights: readonly number[],
  random: () => number = Math.random,
): number | null => {
  if (!weights.every((weight) => weight >= 0)) {
    throw new RangeError("weights must be at least 0");
  }
  const lastPossible = weights.findLastIndex((weight) => weight > 0);
  if (lastPossible === -1) return null;
  let remaining = random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (const [index, weight] of weights.entries()) {
    if (remaining < weight) return index;
    remaining -= weight;
  }
  // Rounding can leave a sliver past the last weight.
  return lastPossible;
};
