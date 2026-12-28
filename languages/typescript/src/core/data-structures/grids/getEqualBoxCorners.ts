import { getRequiredItem } from "../arrays/getRequiredItem.js";
import type { GridPoint } from "./GridPoint.js";
import type { GridSize } from "./GridSize.js";
import { isEqualBox } from "./isEqualBox.js";

/**
 * The top left cell of each box of `size` in `rows` that holds the same item in every cell, row
 * by row. Throws a RangeError for a box with no cells.
 */
export const getEqualBoxCorners = (
  rows: readonly (readonly unknown[])[],
  size: GridSize,
): GridPoint[] => {
  if (size.width < 1 || size.height < 1) throw new RangeError("a box must be at least 1 by 1");
  const lastX = (rows[0]?.length ?? 0) - size.width;
  const lastY = rows.length - size.height;
  const corners: GridPoint[] = [];
  for (let y = 0; y <= lastY; y++) {
    const row = getRequiredItem(rows, y);
    for (let x = 0; x <= lastX; x++) {
      if (isEqualBox(rows, { corner: { x, y }, size }, row[x])) corners.push({ x, y });
    }
  }
  return corners;
};
