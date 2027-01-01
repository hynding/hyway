import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getActivationSlope } from "../getActivationSlope.js";
import { getOutputErrors } from "../getOutputErrors.js";
import type { DenseNetwork } from "./DenseNetwork.js";
import { getLayerOutputs } from "./getLayerOutputs.js";
import { getLayers } from "./getLayers.js";

/**
 * Backpropagation: how fast the cost of a sample grows with each weight of a network. Goes back from
 * the outputs, and tells every layer its share in the errors of the layer after it.
 */
export const getBackpropagation = (
  network: DenseNetwork,
  sample: readonly number[],
  target: readonly number[],
): number[] => {
  const { layerSizes, hiddenActivation, weights } = network;
  const outputs = getLayerOutputs(network, sample);
  const gradient = weights.map(() => 0);
  // Every kind of output comes with the cost whose slope at the sums of the last layer is this.
  let errors = getOutputErrors(getRequiredItem(outputs, outputs.length - 1), target);
  const layers = getLayers(layerSizes);
  for (let index = layers.length - 1; index >= 0; index--) {
    const { inputCount, start } = getRequiredItem(layers, index);
    const inputs = getRequiredItem(outputs, index);
    const shares = inputs.map(() => 0);
    errors.forEach((error, neuron) => {
      const row = start + neuron * (inputCount + 1);
      gradient[row] = error;
      inputs.forEach((input, place) => {
        gradient[row + place + 1] = error * input;
        shares[place] =
          getRequiredItem(shares, place) + error * getRequiredItem(weights, row + place + 1);
      });
    });
    errors = shares.map(
      (share, place) =>
        share * getActivationSlope(hiddenActivation, getRequiredItem(inputs, place)),
    );
  }
  return gradient;
};
