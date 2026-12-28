import type { GridPoint } from "./GridPoint.js";
import type { GridSize } from "./GridSize.js";

/** A box of cells: its top left one and its size. */
interface Box {
  readonly corner: GridPoint;
  readonly size: GridSize;
}

/** Whether every cell of a box in `rows` holds `item`. */
export const isEqualBox = <T>(rows: readonly (readonly T[])[], box: Box, item: T): boolean => {
  const { corner, size } = box;
  for (let y = corner.y; y < corner.y + size.height; y++) {
    const row = rows[y];
    for (let x = corner.x; x < corner.x + size.width; x++) {
      if (row?.[x] !== item) return false;
    }
  }
  return true;
};
