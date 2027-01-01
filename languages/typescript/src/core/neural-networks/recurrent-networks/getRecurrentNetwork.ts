import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRandomWeights } from "../getRandomWeights.js";
import type { RecurrentNetwork } from "./RecurrentNetwork.js";
import type { RecurrentNetworkOptions } from "./RecurrentNetworkOptions.js";

/** A network that knows nothing yet: random weights, small enough that it is sure to settle. */
export const getRecurrentNetwork = (
  { inputCount, hiddenCount = 0, outputCount, activation = "tanh" }: RecurrentNetworkOptions,
  random: () => number = Math.random,
): RecurrentNetwork => {
  assertWholeNumber(inputCount, 1, "input count");
  assertWholeNumber(hiddenCount, 0, "hidden count");
  assertWholeNumber(outputCount, 1, "output count");
  const neuronCount = inputCount + hiddenCount + outputCount;
  const plan = { neuronCount, inputCount: neuronCount, bound: 1 / neuronCount };
  const weights = getRandomWeights(plan, random);
  return { inputCount, hiddenCount, outputCount, activation, weights };
};
