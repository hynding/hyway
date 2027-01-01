import { getSquaredDistance } from "./getSquaredDistance.js";

/**
 * The straight-line distance between two points of any number of dimensions, each a list of
 * its coordinates. Throws a RangeError when the points have different numbers of coordinates.
 */
export const getEuclideanDistance = (
  point: readonly number[],
  otherPoint: readonly number[],
): number => Math.sqrt(getSquaredDistance(point, otherPoint));
