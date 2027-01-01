import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getSoftmax } from "../../math/statistics/getSoftmax.js";
import { getActivationOutput } from "../getActivationOutput.js";
import { getWeightedSum } from "../getWeightedSum.js";
import type { DenseNetwork } from "./DenseNetwork.js";
import { getLayers } from "./getLayers.js";
import type { OutputActivation } from "./OutputActivation.js";

const getOutputs = (activation: OutputActivation, sums: number[]): number[] => {
  switch (activation) {
    case "identity":
      return sums;
    case "sigmoid":
      return sums.map((sum) => getActivationOutput(activation, sum));
    case "softmax":
      return getSoftmax(sums);
  }
};

/** What each layer tells of a sample: the sample itself first, the outputs of the network last. */
export const getLayerOutputs = (
  { layerSizes, hiddenActivation, outputActivation, weights }: DenseNetwork,
  sample: readonly number[],
): (readonly number[])[] => {
  if (sample.length !== layerSizes[0]) {
    throw new RangeError("sample must have as many features as the network has inputs");
  }
  const outputs = [sample];
  const layers = getLayers(layerSizes);
  layers.forEach(({ inputCount, neuronCount, start }, index) => {
    const inputs = getRequiredItem(outputs, index);
    const sums = Array.from({ length: neuronCount }, (_, neuron) =>
      getWeightedSum(weights, start + neuron * (inputCount + 1), inputs),
    );
    const isLast = index === layers.length - 1;
    outputs.push(
      isLast
        ? getOutputs(outputActivation, sums)
        : sums.map((sum) => getActivationOutput(hiddenActivation, sum)),
    );
  });
  return outputs;
};
