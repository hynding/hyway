/** The index of the highest value, the first of equals, or null when there are none. */
export const getHighestIndex = (values: readonly number[]): number | null => {
  let best: { index: number; value: number } | null = null;
  for (const [index, value] of values.entries()) {
    if (best === null || value > best.value) best = { index, value };
  }
  return best === null ? null : best.index;
};
