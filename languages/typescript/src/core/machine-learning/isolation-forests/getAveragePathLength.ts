import { getHarmonicNumber } from "../../math/statistics/getHarmonicNumber.js";

/**
 * Average path length of an unsuccessful search in a binary search tree of `size` items,
 * 2 H(size - 1) - 2 (size - 1) / size; 0 for a size of 0 or 1. Isolation forests use it to
 * normalise path lengths and to stand in for the splits a leaf of `size` samples would still need.
 */
export const getAveragePathLength = (size: number): number => {
  if (!Number.isInteger(size) || size < 0) {
    throw new RangeError("size must be a whole number of at least 0");
  }
  if (size <= 1) {
    return 0;
  }
  return 2 * getHarmonicNumber(size - 1) - (2 * (size - 1)) / size;
};
