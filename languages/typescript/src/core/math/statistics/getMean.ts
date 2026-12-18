/** Arithmetic mean of the values, summed in order. */
export const getMean = (values: readonly number[]): number => {
  if (values.length === 0) {
    throw new RangeError("values must not be empty");
  }
  const total = values.reduce((sum, value) => sum + value, 0);
  return total / values.length;
};
