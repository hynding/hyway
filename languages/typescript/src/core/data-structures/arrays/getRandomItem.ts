import { getRequiredItem } from "./getRequiredItem.js";

/** Uniformly random element, or null when the array is empty. */
export const getRandomItem = <T>(
  items: readonly T[],
  random: () => number = Math.random,
): T | null => {
  if (items.length === 0) {
    return null;
  }
  return getRequiredItem(items, Math.min(items.length - 1, Math.floor(random() * items.length)));
};
