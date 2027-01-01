import { getShareImpurity } from "./getShareImpurity.js";

/**
 * Gini impurity of the labels: the chance that two labels drawn with replacement differ.
 * 0 when every label is the same (or there are none). Counts are summed in order of first appearance.
 */
export const getGiniImpurity = (labels: readonly unknown[]): number => {
  const counts = new Map<unknown, number>();
  for (const label of labels) {
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return getShareImpurity(counts.values(), labels.length);
};
