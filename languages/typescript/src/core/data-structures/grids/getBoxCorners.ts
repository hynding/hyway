import { getGridPoints } from "./getGridPoints.js";
import type { GridPoint } from "./GridPoint.js";
import type { GridSize } from "./GridSize.js";

/**
 * The top left cell of each place a box of `size` has in `rows`, row by row. Throws a RangeError
 * for a box with no cells.
 */
export const getBoxCorners = (
  rows: readonly (readonly unknown[])[],
  { width, height }: GridSize,
): GridPoint[] => {
  if (width < 1 || height < 1) throw new RangeError("a box must be at least 1 by 1");
  return getGridPoints({
    width: Math.max(0, (rows[0]?.length ?? 0) - width + 1),
    height: Math.max(0, rows.length - height + 1),
  });
};
