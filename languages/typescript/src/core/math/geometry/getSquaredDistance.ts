import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";

/**
 * The square of the straight-line distance between two points of any number of dimensions. It takes
 * no root, so it is the one to compare distances by. Throws a RangeError when the points have
 * different numbers of coordinates.
 */
export const getSquaredDistance = (
  point: readonly number[],
  otherPoint: readonly number[],
): number => {
  if (point.length !== otherPoint.length) {
    throw new RangeError("points must have the same number of coordinates");
  }
  return point.reduce((sum, coordinate, dimension) => {
    const difference = coordinate - getRequiredItem(otherPoint, dimension);
    return sum + difference * difference;
  }, 0);
};
