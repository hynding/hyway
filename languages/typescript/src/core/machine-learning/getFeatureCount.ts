/** The number of features every sample has; throws a RangeError when there are no samples or they disagree. */
export const getFeatureCount = (samples: readonly (readonly number[])[]): number => {
  const first = samples[0];
  if (first === undefined) {
    throw new RangeError("samples must not be empty");
  }
  if (first.length === 0) {
    throw new RangeError("samples must have at least one feature");
  }
  if (samples.some((sample) => sample.length !== first.length)) {
    throw new RangeError("every sample must have the same number of features");
  }
  return first.length;
};
