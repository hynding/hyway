import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";

/**
 * The straight-line distance between two points of any number of dimensions, each a list of
 * its coordinates. Throws a RangeError when the points have different numbers of coordinates.
 */
export function getEuclideanDistance(
  point: readonly number[],
  otherPoint: readonly number[],
): number {
  if (point.length !== otherPoint.length) {
    throw new RangeError("points must have the same number of coordinates");
  }
  const total = point.reduce((sum, coordinate, dimension) => {
    const difference = coordinate - getRequiredItem(otherPoint, dimension);
    return sum + difference * difference;
  }, 0);
  return Math.sqrt(total);
}
