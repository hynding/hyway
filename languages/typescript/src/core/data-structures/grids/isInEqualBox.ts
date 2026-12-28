import { getGridItem } from "./getGridItem.js";
import type { GridPoint } from "./GridPoint.js";
import type { GridSize } from "./GridSize.js";
import { isEqualBox } from "./isEqualBox.js";

/** Whether some box of `size` with `point` in it holds the same item in every cell. */
export const isInEqualBox = (
  rows: readonly (readonly unknown[])[],
  point: GridPoint,
  size: GridSize,
): boolean => {
  const item = getGridItem(rows, point);
  const lastX = Math.min(point.x, (rows[0]?.length ?? 0) - size.width);
  const lastY = Math.min(point.y, rows.length - size.height);
  for (let y = Math.max(0, point.y - size.height + 1); y <= lastY; y++) {
    for (let x = Math.max(0, point.x - size.width + 1); x <= lastX; x++) {
      if (isEqualBox(rows, { corner: { x, y }, size }, item)) return true;
    }
  }
  return false;
};
