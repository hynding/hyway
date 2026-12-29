import type { GridPoint } from "../../core/index.js";

/** The cells between two points, along the columns and then along the rows. */
export const getCellDistance = (from: GridPoint, to: GridPoint): number =>
  Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
