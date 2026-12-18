/**
 * Gini impurity of the labels: the chance that two labels drawn with replacement differ.
 * 0 when every label is the same (or there are none). Counts are summed in order of first appearance.
 */
export const getGiniImpurity = (labels: readonly unknown[]): number => {
  if (labels.length === 0) {
    return 0;
  }
  const counts = new Map<unknown, number>();
  for (const label of labels) {
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  let sumOfSquares = 0;
  for (const count of counts.values()) {
    const share = count / labels.length;
    sumOfSquares += share * share;
  }
  return 1 - sumOfSquares;
};
