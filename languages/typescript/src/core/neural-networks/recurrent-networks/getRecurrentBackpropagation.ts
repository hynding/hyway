import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getActivationSlope } from "../getActivationSlope.js";
import { getOutputErrors } from "../getOutputErrors.js";
import { getSettledState } from "./getSettledState.js";
import { getSettledValues } from "./getSettledValues.js";
import type { RecurrentNetwork } from "./RecurrentNetwork.js";

/**
 * Recurrent backpropagation (Almeida's and Pineda's): how fast half the squared error of a sample
 * grows with each weight of a network that settles. The errors settle too, in a network that runs
 * the other way round.
 */
export const getRecurrentBackpropagation = (
  network: RecurrentNetwork,
  sample: readonly number[],
  target: readonly number[],
): number[] => {
  const { activation, outputCount, weights } = network;
  const { values } = getSettledState(network, sample);
  const firstOutput = values.length - outputCount;
  const outputErrors = getOutputErrors(values.slice(firstOutput), target);
  const slopes = values.map((value) => getActivationSlope(activation, value));
  const errors = getSettledValues(values.length, (current) =>
    slopes.map((slope, neuron) => {
      const error = current.reduce(
        (sum, other, index) => {
          const weight = getRequiredItem(weights, index * (values.length + 1) + neuron + 1);
          return sum + other * weight;
        },
        outputErrors[neuron - firstOutput] ?? 0,
      );
      return slope * error;
    }),
  );
  return errors.values.flatMap((error) => [error, ...values.map((value) => error * value)]);
};
