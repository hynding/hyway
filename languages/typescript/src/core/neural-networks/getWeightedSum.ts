import { getRequiredItem } from "../data-structures/arrays/getRequiredItem.js";

/** What a neuron is told: its bias, at `start` among the weights, and the inputs by those after it. */
export const getWeightedSum = (
  weights: readonly number[],
  start: number,
  inputs: readonly number[],
): number =>
  inputs.reduce(
    (sum, input, index) => sum + input * getRequiredItem(weights, start + index + 1),
    getRequiredItem(weights, start),
  );
