import { getRequiredItem } from "../arrays/getRequiredItem.js";
import type { GridPoint } from "./GridPoint.js";

/**
 * The rows with the item at each of `points` replaced by the one at its place in `items`. Rows
 * without such a point are the ones given, not copies. Throws a RangeError when there are not as
 * many items as points, or a point is outside the rows.
 */
export const getReplacedGridItems = <T>(
  rows: readonly T[][],
  points: readonly GridPoint[],
  items: readonly T[],
): T[][] => {
  if (points.length !== items.length) {
    throw new RangeError("there must be as many items as points");
  }
  const replaced = [...rows];
  points.forEach(({ x, y }, place) => {
    const row = getRequiredItem(rows, y);
    getRequiredItem(row, x);
    // The first point in a row copies it; the ones after it change the copy.
    const copy = replaced[y] === row ? [...row] : getRequiredItem(replaced, y);
    copy[x] = getRequiredItem(items, place);
    replaced[y] = copy;
  });
  return replaced;
};
