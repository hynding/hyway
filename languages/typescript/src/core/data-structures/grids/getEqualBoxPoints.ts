import { getEqualBoxCorners } from "./getEqualBoxCorners.js";
import { getMatchingPoints } from "./getMatchingPoints.js";
import type { GridPoint } from "./GridPoint.js";
import type { GridSize } from "./GridSize.js";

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
    for (const { x, y } of getEqualBoxCorners(rows, size)) {
      for (const line of marks.slice(y, y + size.height)) line.fill(true, x, x + size.width);
    }
  }
  return getMatchingPoints(marks, (isMarked) => isMarked);
};
