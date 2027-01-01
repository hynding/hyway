/** The products of the numbers at each place of two vectors, added up. */
export const getDotProduct = (
  vector: readonly number[],
  otherVector: readonly number[],
): number => {
  if (vector.length !== otherVector.length) {
    throw new RangeError("vectors must have the same length");
  }
  return vector.reduce((sum, value, index) => sum + value * (otherVector[index] ?? 0), 0);
};
