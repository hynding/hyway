import { getRequiredItem } from "./getRequiredItem.js";
import type { MergedLineEntry } from "./MergedLineEntry.js";

/**
 * Packs a line toward its start, merging each adjacent mergeable pair at most once
 * (leading pairs first). Empty slots (null/undefined) are dropped. This is the
 * 2048 slide step, independent of the cell contents.
 */
export const getMergedLine = <T>(
  line: readonly (T | null | undefined)[],
  canMerge: (a: T, b: T) => boolean,
  merge: (a: T, b: T) => T,
): MergedLineEntry<T>[] => {
  const items: { value: T; index: number }[] = [];
  line.forEach((value, index) => {
    if (value !== null && value !== undefined) {
      items.push({ value, index });
    }
  });
  const result: MergedLineEntry<T>[] = [];
  for (let i = 0; i < items.length; i++) {
    const a = getRequiredItem(items, i);
    const b = items[i + 1];
    if (b !== undefined && canMerge(a.value, b.value)) {
      result.push({ value: merge(a.value, b.value), sources: [a.index, b.index] });
      i++;
    } else {
      result.push({ value: a.value, sources: [a.index] });
    }
  }
  return result;
};
