import { getRandomItem } from "./getRandomItem.js";

/** A uniformly random index of an item equal (`===`) to `value`, or null when there is none. */
export const getRandomIndexOf = (
  items: readonly unknown[],
  value: unknown,
  random: () => number = Math.random,
): number | null => {
  const indices = items.flatMap((item, index) => (item === value ? [index] : []));
  return getRandomItem(indices, random);
};
