import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRandomWeights } from "../getRandomWeights.js";
import type { DenseNetwork } from "./DenseNetwork.js";
import type { DenseNetworkOptions } from "./DenseNetworkOptions.js";
import { getLayers } from "./getLayers.js";

const SPREAD = 6;

/**
 * A network that knows nothing yet: random weights, small enough that what the layers tell neither
 * grows nor fades from one to the next (Glorot's), and no bias.
 */
export const getDenseNetwork = (
  { layerSizes, hiddenActivation = "tanh", outputActivation = "identity" }: DenseNetworkOptions,
  random: () => number = Math.random,
): DenseNetwork => {
  assertWholeNumber(layerSizes.length, 2, "layer count");
  for (const size of layerSizes) assertWholeNumber(size, 1, "layer size");
  const weights = getLayers(layerSizes).flatMap(({ inputCount, neuronCount }) => {
    const bound = Math.sqrt(SPREAD / (inputCount + neuronCount));
    return getRandomWeights({ inputCount, neuronCount, bound }, random);
  });
  return { layerSizes, hiddenActivation, outputActivation, weights };
};
