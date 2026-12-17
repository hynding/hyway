import type { FixedLengthArray } from "./FixedLengthArray.js";

/**
 * The `count` items starting at `start`, as a tuple; throws a RangeError unless they are all
 * inside the array. Use it to read fixed-size records from flat arrays.
 */
export const getRequiredItems = <T, N extends number>(
  items: ArrayLike<T>,
  start: number,
  count: N,
): FixedLengthArray<T, N> => {
  const end = start + count;
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(count) ||
    start < 0 ||
    count < 0 ||
    end > items.length
  ) {
    throw new RangeError(
      `${count} items from index ${start} are outside an array of ${items.length} items`,
    );
  }
  // The bounds check above guarantees `count` defined items; the type can't see it.
  return Array.from(items).slice(start, end) as unknown as FixedLengthArray<T, N>;
};
