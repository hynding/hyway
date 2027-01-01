import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";

/**
 * The point a `share` of the way from one point to another: 0 is at the first, 1 at the other, 2 as
 * far again beyond it, and below 0 away from it.
 */
export const getPointBetween = (
  point: readonly number[],
  otherPoint: readonly number[],
  share: number,
): number[] => {
  if (point.length !== otherPoint.length) {
    throw new RangeError("points must have the same number of coordinates");
  }
  return point.map((value, index) => value + share * (getRequiredItem(otherPoint, index) - value));
};
