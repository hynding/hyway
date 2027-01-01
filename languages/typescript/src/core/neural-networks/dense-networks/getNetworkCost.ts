import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { TrainingSet } from "../../machine-learning/TrainingSet.js";
import { getMean } from "../../math/statistics/getMean.js";
import { assertTarget } from "../assertTarget.js";
import type { DenseNetwork } from "./DenseNetwork.js";
import { getNetworkOutput } from "./getNetworkOutput.js";
import type { OutputActivation } from "./OutputActivation.js";

/** How surprising something is when it had a chance, as far as it happened. */
const getSurprise = (happened: number, chance: number): number =>
  happened === 0 ? 0 : -happened * Math.log(chance);

const getOutputCost = (activation: OutputActivation, output: number, target: number): number => {
  switch (activation) {
    case "identity":
      return (output - target) ** 2 / 2;
    case "sigmoid":
      return getSurprise(target, output) + getSurprise(1 - target, 1 - output);
    case "softmax":
      return getSurprise(target, output);
  }
};

/**
 * What training a network makes low: the mean over the samples of half the squared error, or of how
 * surprising the targets are when the outputs are chances (cross entropy).
 */
export const getNetworkCost = (
  network: DenseNetwork,
  trainingSet: TrainingSet<readonly number[]>,
): number => {
  const costs = trainingSet.samples.map((sample, index) => {
    const outputs = getNetworkOutput(network, sample);
    const target = getRequiredItem(trainingSet.labels, index);
    assertTarget(outputs, target);
    return outputs.reduce(
      (cost, output, place) =>
        cost + getOutputCost(network.outputActivation, output, getRequiredItem(target, place)),
      0,
    );
  });
  return getMean(costs);
};
