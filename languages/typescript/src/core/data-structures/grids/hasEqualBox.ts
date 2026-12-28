import { getEqualBoxCorners } from "./getEqualBoxCorners.js";
import type { GridSize } from "./GridSize.js";

/**
 * Whether some box of one of the sizes holds the same item in every cell. A run of items in a
 * row or column is a box one cell wide.
 */
export const hasEqualBox = (
  rows: readonly (readonly unknown[])[],
  sizes: readonly GridSize[],
): boolean => sizes.some((size) => getEqualBoxCorners(rows, size).length > 0);
