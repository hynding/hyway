/**
 * Uniformly random index in [0, count) that is not in `occupied`, or null when all are. Gives
 * what `getRandomItem` would give of `getUnoccupiedIndices`, without listing them.
 */
export const getRandomUnoccupiedIndex = (
  count: number,
  occupied: Iterable<number>,
  random: () => number = Math.random,
): number | null => {
  const taken = new Uint8Array(count);
  let freeCount = count;
  for (const index of occupied) {
    // An index outside the array reads as undefined, so it takes nothing.
    if (taken[index] === 0) {
      taken[index] = 1;
      freeCount--;
    }
  }
  if (freeCount === 0) return null;
  let skippedCount = Math.min(freeCount - 1, Math.floor(random() * freeCount));
  let index = 0;
  while (skippedCount > 0 || taken[index] === 1) {
    if (taken[index] === 0) skippedCount--;
    index++;
  }
  return index;
};
