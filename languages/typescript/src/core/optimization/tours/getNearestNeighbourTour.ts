import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { requireNode } from "../../data-structures/graphs/requireNode.js";

/**
 * The greedy round trip: from `start` always on to the nearest place not visited yet, the lowest of
 * equally near ones. Quick to find and often a quarter longer than it has to be.
 */
export const getNearestNeighbourTour = (
  distances: readonly (readonly number[])[],
  start: number,
): number[] => {
  let place = requireNode(start, distances.length);
  const tour = [place];
  const unvisited = new Set(distances.keys());
  unvisited.delete(place);
  while (unvisited.size > 0) {
    const row = getRequiredItem(distances, place);
    place = [...unvisited].reduce((nearest, other) =>
      getRequiredItem(row, other) < getRequiredItem(row, nearest) ? other : nearest,
    );
    unvisited.delete(place);
    tour.push(place);
  }
  return tour;
};
