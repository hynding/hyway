import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";

/**
 * How long a round trip through the places of `tour` is, back to the first. `distances` has a row
 * per place, with the way from it to each.
 */
export const getTourLength = (
  distances: readonly (readonly number[])[],
  tour: readonly number[],
): number =>
  tour.reduce((length, place, index) => {
    const next = getRequiredItem(tour, (index + 1) % tour.length);
    return length + getRequiredItem(getRequiredItem(distances, place), next);
  }, 0);
