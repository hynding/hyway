import { getBoxCorners } from "./getBoxCorners.js";
import { getGridItem } from "./getGridItem.js";
import type { GridSize } from "./GridSize.js";
import { isEqualBox } from "./isEqualBox.js";

/**
 * Whether some box of one of the sizes holds the same item in every cell. A run of items in a
 * row or column is a box one cell wide.
 */
export const hasEqualBox = (
  rows: readonly (readonly unknown[])[],
  sizes: readonly GridSize[],
): boolean =>
  sizes.some((size) =>
    getBoxCorners(rows, size).some((corner) =>
      isEqualBox(rows, { corner, size }, getGridItem(rows, corner)),
    ),
  );
