/**
 * Shares that add up to 1, each in proportion to e to the power of its value: the higher a value, the
 * larger its share. Turns scores, or the logarithms of chances, into chances.
 */
export const getSoftmax = (values: readonly number[]): number[] => {
  // Measured from the highest, no power can overflow.
  const highest = values.reduce((most, value) => Math.max(most, value), -Infinity);
  const powers = values.map((value) => Math.exp(value - highest));
  const total = powers.reduce((sum, power) => sum + power, 0);
  return powers.map((power) => power / total);
};
