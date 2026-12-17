import type { EqualRun } from "./EqualRun.js";

/**
 * Runs of equal neighbouring items (compared with `===`) that are at least `minLength` long, in order.
 * Throws a RangeError when `minLength` is below 1.
 */
export const getEqualRuns = (items: readonly unknown[], minLength: number): EqualRun[] => {
  if (minLength < 1) throw new RangeError("min length must be at least 1");
  const runs: EqualRun[] = [];
  let start = 0;
  for (let i = 1; i <= items.length; i++) {
    if (i < items.length && items[i] === items[start]) continue;
    if (i - start >= minLength) runs.push({ start, length: i - start });
    start = i;
  }
  return runs;
};
