import { getRequiredItem } from "./getRequiredItem.js";

/** A shuffled copy of the items (Fisher-Yates, from the last item down). */
export const getShuffledArray = <T>(
  array: readonly T[],
  random: () => number = Math.random,
): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.min(Math.floor(random() * (i + 1)), i);
    [shuffled[i], shuffled[j]] = [getRequiredItem(shuffled, j), getRequiredItem(shuffled, i)];
  }
  return shuffled;
};
