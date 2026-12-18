import { getRequiredItem } from "./getRequiredItem.js";

/** `count` items picked uniformly at random with replacement, so an item may appear more than once. */
export const getBootstrapSample = <T>(
  items: readonly T[],
  count: number,
  random: () => number = Math.random,
): T[] => {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError("count must be a whole number of at least 0");
  }
  if (count > 0 && items.length === 0) {
    throw new RangeError("items must not be empty");
  }
  return Array.from({ length: count }, () =>
    getRequiredItem(items, Math.min(items.length - 1, Math.floor(random() * items.length))),
  );
};
