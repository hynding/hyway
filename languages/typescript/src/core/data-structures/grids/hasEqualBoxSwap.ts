import { getRequiredItem } from "../arrays/getRequiredItem.js";
import { getGridItem } from "./getGridItem.js";
import type { GridPoint } from "./GridPoint.js";
import type { GridSize } from "./GridSize.js";
import { hasEqualBox } from "./hasEqualBox.js";
import { isInEqualBox } from "./isInEqualBox.js";

const swapItems = (rows: unknown[][], first: GridPoint, second: GridPoint): void => {
  const item = getGridItem(rows, first);
  getRequiredItem(rows, first.y)[first.x] = getGridItem(rows, second);
  getRequiredItem(rows, second.y)[second.x] = item;
};

/**
 * Whether swapping some two items that share an edge leaves a box of one of the sizes with the
 * same item in every cell, as `hasEqualBox` finds them.
 */
export const hasEqualBoxSwap = (
  rows: readonly (readonly unknown[])[],
  sizes: readonly GridSize[],
): boolean => {
  // A box that is there already outlasts a swap of two of its own items, so any swap will do.
  const hasBox = hasEqualBox(rows, sizes);
  const tried = rows.map((row) => [...row]);
  /** Swaps, looks only at the boxes that the two items can have changed, and swaps back. */
  const isMakingBox = (first: GridPoint, second: GridPoint): boolean => {
    if (getGridItem(tried, first) === getGridItem(tried, second)) return false;
    swapItems(tried, first, second);
    const isMade = sizes.some(
      (size) => isInEqualBox(tried, first, size) || isInEqualBox(tried, second, size),
    );
    swapItems(tried, first, second);
    return isMade;
  };
  return rows.some((row, y) =>
    row.some((_, x) => {
      const point = { x, y };
      const besides = [
        { x: x + 1, y },
        { x, y: y + 1 },
      ].filter((other) => other.x < row.length && other.y < rows.length);
      return besides.some((other) => hasBox || isMakingBox(point, other));
    }),
  );
};
