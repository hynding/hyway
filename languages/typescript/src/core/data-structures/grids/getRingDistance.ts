import type { GridPoint } from "./GridPoint.js";

/**
 * Steps from a point to the nearest of `centers`, where a diagonal step counts as one. Throws a
 * RangeError when there are no centers.
 */
export const getRingDistance = (point: GridPoint, centers: readonly GridPoint[]): number => {
  if (centers.length === 0) throw new RangeError("there must be at least one center");
  return Math.min(
    ...centers.map(({ x, y }) => Math.max(Math.abs(x - point.x), Math.abs(y - point.y))),
  );
};
