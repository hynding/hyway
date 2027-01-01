import { getWeightedIndex } from "../../data-structures/arrays/getWeightedIndex.js";
import { getSoftmax } from "../../math/statistics/getSoftmax.js";

/** An action drawn by the chances that the preferences of a state give. */
export const getPreferredAction = (preferences: readonly number[], random: () => number): number =>
  getWeightedIndex(getSoftmax(preferences), random) ?? 0;
