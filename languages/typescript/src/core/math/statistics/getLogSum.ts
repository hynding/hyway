/**
 * The logarithm of the sum of the numbers whose logarithms are given, for numbers too small or too
 * large to add up themselves.
 */
export const getLogSum = (logarithms: readonly number[]): number => {
  const highest = logarithms.reduce((most, value) => Math.max(most, value), -Infinity);
  if (highest === -Infinity) return highest;
  return highest + Math.log(logarithms.reduce((sum, value) => sum + Math.exp(value - highest), 0));
};
