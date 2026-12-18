import { getRequiredItem } from "./getRequiredItem.js";

/**
 * `count` different items picked uniformly at random without replacement, in the order picked.
 * A partial Fisher-Yates shuffle: one random number per pick.
 */
export const getRandomSubset = <T>(
  items: readonly T[],
  count: number,
  random: () => number = Math.random,
): T[] => {
  if (!Number.isInteger(count) || count < 0 || count > items.length) {
    throw new RangeError("count must be between 0 and the number of items");
  }
  const pool = [...items];
  for (let index = 0; index < count; index++) {
    const remaining = pool.length - index;
    const pick = index + Math.min(remaining - 1, Math.floor(random() * remaining));
    const picked = getRequiredItem(pool, pick);
    pool[pick] = getRequiredItem(pool, index);
    pool[index] = picked;
  }
  return pool.slice(0, count);
};
