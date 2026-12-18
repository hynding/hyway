/**
 * Index of the first appearance of the item that appears most often (compared with `===`), or
 * null when the array is empty. A tie goes to the tied item that appears first.
 */
export const getMostFrequentIndex = (items: readonly unknown[]): number | null => {
  // Keyed by item, in order of first appearance: [index of first appearance, count].
  const tallies = new Map<unknown, [number, number]>();
  items.forEach((item, index) => {
    const [firstIndex, count] = tallies.get(item) ?? [index, 0];
    tallies.set(item, [firstIndex, count + 1]);
  });
  let best: number | null = null;
  let bestCount = 0;
  for (const [firstIndex, count] of tallies.values()) {
    if (count > bestCount) {
      best = firstIndex;
      bestCount = count;
    }
  }
  return best;
};
