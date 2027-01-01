import { getActivationOutput } from "../getActivationOutput.js";
import { getWeightedSum } from "../getWeightedSum.js";
import { getSettledValues } from "./getSettledValues.js";
import type { RecurrentNetwork } from "./RecurrentNetwork.js";
import type { SettledState } from "./SettledState.js";

/**
 * What the neurons of a network tell of a sample, all of them, once it stays the same. The outputs
 * of the network are the last ones.
 */
export const getSettledState = (
  { inputCount, hiddenCount, outputCount, activation, weights }: RecurrentNetwork,
  sample: readonly number[],
): SettledState => {
  if (sample.length !== inputCount) {
    throw new RangeError("sample must have as many features as the network has inputs");
  }
  const neuronCount = inputCount + hiddenCount + outputCount;
  return getSettledValues(neuronCount, (values) =>
    values.map((_, neuron) => {
      const sum = getWeightedSum(weights, neuron * (neuronCount + 1), values);
      return getActivationOutput(activation, sum + (sample[neuron] ?? 0));
    }),
  );
};
