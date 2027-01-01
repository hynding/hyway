import { getStretch } from "./getStretch.js";

/**
 * The items with a random stretch of them the other way round (a 2-opt move), which takes two crossing
 * ways out of a tour. A neighbour for simulated annealing and a mutant for a genetic algorithm.
 */
export const getRandomReversal = <T>(
  items: readonly T[],
  random: () => number = Math.random,
): T[] => {
  if (items.length === 0) return [];
  const [from, to] = getStretch(items.length, random);
  return [...items.slice(0, from), ...items.slice(from, to + 1).reverse(), ...items.slice(to + 1)];
};
