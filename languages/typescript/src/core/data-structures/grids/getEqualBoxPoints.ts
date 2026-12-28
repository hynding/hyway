import { getRequiredItem } from "../arrays/getRequiredItem.js";
import { getBoxCorners } from "./getBoxCorners.js";
import { getGridItem } from "./getGridItem.js";
import { getMatchingPoints } from "./getMatchingPoints.js";
import type { GridPoint } from "./GridPoint.js";
import type { GridSize } from "./GridSize.js";
import { isEqualBox } from "./isEqualBox.js";

/**
 * The points in a box of one of the sizes that holds the same item in every cell, each once, row
 * by row from the top left. A run of items in a row or column is a box one cell wide.
 */
export const getEqualBoxPoints = (
  rows: readonly (readonly unknown[])[],
  sizes: readonly GridSize[],
): GridPoint[] => {
  const marks = rows.map((row) => row.map(() => false));
  for (const size of sizes) {
    for (const corner of getBoxCorners(rows, size)) {
      if (!isEqualBox(rows, { corner, size }, getGridItem(rows, corner))) continue;
      for (let y = corner.y; y < corner.y + size.height; y++) {
        getRequiredItem(marks, y).fill(true, corner.x, corner.x + size.width);
      }
    }
  }
  return getMatchingPoints(marks, (isMarked) => isMarked);
};
