import { getSquaredDistance } from "./getSquaredDistance.js";

/** The index of the point nearest to `point`, the first of equals, or null when there are none. */
export const getNearestIndex = (
  points: readonly (readonly number[])[],
  point: readonly number[],
): number | null => {
  let nearest: number | null = null;
  let least = Infinity;
  for (const [index, other] of points.entries()) {
    const distance = getSquaredDistance(other, point);
    if (nearest === null || distance < least) {
      nearest = index;
      least = distance;
    }
  }
  return nearest;
};
