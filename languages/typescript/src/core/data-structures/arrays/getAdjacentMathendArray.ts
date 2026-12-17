import { getRequiredItem } from "./getRequiredItem.js";
import type { MathendOptions } from "./MathendOptions.js";

const DEFAULT_MATCH_COUNT = 2;

/** How many values from `start` equal the value there, counting at most `limit`. */
const getRunLength = (values: readonly number[], start: number, limit: number): number => {
  let length = 1;
  while (length < limit && values[start + length] === values[start]) {
    length++;
  }
  return length;
};

/** `values` with each run of `matchCount` equal values merged into one, read from the first. */
const mergeRuns = (
  values: readonly number[],
  matchCount: number,
  equation: (value: number) => number,
): number[] => {
  const merged: number[] = [];
  let index = 0;
  while (index < values.length) {
    const value = getRequiredItem(values, index);
    const runLength = getRunLength(values, index, matchCount);
    merged.push(runLength === matchCount ? equation(value) : value);
    index += runLength;
  }
  return merged;
};

/**
 * Slides `array`'s values toward one side, skipping empty slots, merges each run of
 * `matchCount` equal neighbours with `equation`, and pads back to the array's length.
 */
export const getAdjacentMathendArray = (
  array: readonly number[],
  {
    side = "start",
    equation = (value) => value * 2,
    emptyValue = 0,
    matchCount = DEFAULT_MATCH_COUNT,
  }: MathendOptions = {},
): number[] => {
  const values = array.filter((value) => value !== emptyValue);
  const ordered = side === "end" ? values.reverse() : values;
  const merged = mergeRuns(ordered, matchCount, equation);
  const padded = [...merged, ...Array<number>(array.length - merged.length).fill(emptyValue)];
  return side === "end" ? padded.reverse() : padded;
};
