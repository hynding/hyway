import type { GridPoint } from "./GridPoint.js";

/** Whether two grid points are the same cell. */
export const isSameGridPoint = (first: GridPoint, second: GridPoint): boolean =>
  first.x === second.x && first.y === second.y;
