import {
  type DenseNetwork,
  getBackpropagation,
  getDenseNetwork,
  getHighestIndex,
  getNetworkCost,
  getNetworkOutput,
  getTrainedNetwork,
} from "hyway/core";
import { createSequence } from "../../lab/createSequence.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import type { ClassMethod } from "./ClassMethod.ts";
import { NETWORK, NETWORK_STRIDE } from "./constants.ts";

/** A dense network after more and more epochs, each going on from the one before. */
export const getNetworkLearner: ClassMethod["getLearner"] = ({
  trainingSet: { samples, labels },
  values,
  getRandom,
}) => {
  const labelCount = Math.max(...labels) + 1;
  const neurons = getNumberValue(values, "neurons");
  const random = getRandom();
  // A target says 1 for the sample's own label and 0 for the others.
  const targets = labels.map((label) =>
    Array.from({ length: labelCount }, (_, other) => (other === label ? 1 : 0)),
  );
  const trainingSet = { samples, labels: targets };
  const first = getDenseNetwork(
    { layerSizes: [2, neurons, neurons, labelCount], outputActivation: "softmax" },
    random,
  );
  const getNetwork = createSequence<DenseNetwork>(first, (network) =>
    getTrainedNetwork(
      { network, trainingSet, getGradient: getBackpropagation },
      { ...NETWORK, epochCount: NETWORK_STRIDE },
      random,
    ),
  );
  return (step) => {
    const network = getNetwork(step);
    return {
      getLabel: (sample) => getHighestIndex(getNetworkOutput(network, sample)) ?? 0,
      findings: [
        ["Weights", network.weights.length.toString()],
        ["Cost", getReadableNumber(getNetworkCost(network, trainingSet))],
      ],
    };
  };
};
