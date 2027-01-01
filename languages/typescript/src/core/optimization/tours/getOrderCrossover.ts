import { getStretch } from "./getStretch.js";

/**
 * A child of two orders of the same different items: a random stretch of the first parent, where it
 * stood, and around it the other items in the order of the second. For a genetic algorithm on tours.
 */
export const getOrderCrossover = <T>(
  [parent, otherParent]: readonly [readonly T[], readonly T[]],
  random: () => number = Math.random,
): T[] => {
  if (parent.length !== otherParent.length) {
    throw new RangeError("parents must have the same length");
  }
  if (parent.length === 0) return [];
  const [from, to] = getStretch(parent.length, random);
  const stretch = parent.slice(from, to + 1);
  const kept = new Set(stretch);
  const others = otherParent.filter((item) => !kept.has(item));
  return [...others.slice(0, from), ...stretch, ...others.slice(from)];
};
