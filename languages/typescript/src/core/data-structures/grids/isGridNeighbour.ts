import type { GridPoint } from "./GridPoint.js";

/** Whether two grid points share an edge. */
export const isGridNeighbour = (first: GridPoint, second: GridPoint): boolean =>
  Math.abs(first.x - second.x) + Math.abs(first.y - second.y) === 1;
