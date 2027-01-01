import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getSortedItems } from "../../data-structures/arrays/getSortedItems.js";
import { getEuclideanDistance } from "../../math/geometry/getEuclideanDistance.js";

/** The places of the `count` samples nearest to `sample`, the nearest first, the first of equals. */
export const getNearestNeighbourIndices = (
  samples: readonly (readonly number[])[],
  sample: readonly number[],
  count: number,
): number[] => {
  assertWholeNumber(count, 1, "count");
  const distances = samples.map((other, index) => ({
    index,
    distance: getEuclideanDistance(other, sample),
  }));
  return getSortedItems(distances, ({ distance }) => distance)
    .slice(0, count)
    .map(({ index }) => index);
};
