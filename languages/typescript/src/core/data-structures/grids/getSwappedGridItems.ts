import { getGridItem } from "./getGridItem.js";
import { getReplacedGridItems } from "./getReplacedGridItems.js";
import type { GridPoint } from "./GridPoint.js";

/** The rows with the items at two points in each other's place. */
export const getSwappedGridItems = <T>(
  rows: readonly T[][],
  first: GridPoint,
  second: GridPoint,
): T[][] =>
  getReplacedGridItems(
    rows,
    [first, second],
    [getGridItem(rows, second), getGridItem(rows, first)],
  );
