import type { Direction } from "../../math/geometry/Direction.js";
import type { GridPoint } from "./GridPoint.js";
import { getSteppedPoint } from "./getSteppedPoint.js";

/**
 * The points passed going from `from` in `direction` for as long as they are open, without `from`
 * itself; empty when the first one is not open. `isOpen` must end the path, at the grid's edge at
 * the latest.
 */
export const getOpenPath = (
  from: GridPoint,
  direction: Direction,
  isOpen: (point: GridPoint) => boolean,
): GridPoint[] => {
  const path: GridPoint[] = [];
  let next = getSteppedPoint(from, direction);
  while (isOpen(next)) {
    path.push(next);
    next = getSteppedPoint(next, direction);
  }
  return path;
};
