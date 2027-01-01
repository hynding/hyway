import {
  type DenseNetwork,
  getBackpropagation,
  getDenseNetwork,
  getNetworkOutput,
  getRecurrentBackpropagation,
  getRecurrentNetwork,
  getRequiredItem,
  getSettledState,
  getTrainedNetwork,
  type RecurrentNetwork,
  type TrainingSet,
} from "hyway/core";
import { createSequence } from "../../lab/createSequence.ts";
import {
  NETWORK,
  NETWORK_LAYERS,
  NETWORK_STRIDE,
  RECURRENT,
  RECURRENT_TRAINING,
  STEPS,
} from "./constants.ts";
import type { CurveMethod } from "./CurveMethod.ts";

/** Samples whose target is a list, as networks take it. */
const getTargets = ({ samples, labels }: TrainingSet<number>): TrainingSet<readonly number[]> => ({
  samples,
  labels: labels.map((label) => [label]),
});

/** The networks that learn a curve. */
export const NETWORK_METHODS: Readonly<Record<string, CurveMethod>> = {
  network: {
    label: "Neural network",
    sources: [
      "neural-networks/dense-networks/getDenseNetwork",
      "neural-networks/getTrainedNetwork",
      "neural-networks/dense-networks/getBackpropagation",
    ],
    stepName: "stage",
    lastStep: STEPS.network,
    note: "Two layers of eight neurons, trained by backpropagation. Each stage is five times through the samples.",
    getLearner: ({ trainingSet, getRandom }) => {
      const random = getRandom();
      const targets = getTargets(trainingSet);
      const getNetwork = createSequence<DenseNetwork>(
        getDenseNetwork({ layerSizes: NETWORK_LAYERS }, random),
        (network) =>
          getTrainedNetwork(
            { network, trainingSet: targets, getGradient: getBackpropagation },
            { ...NETWORK, epochCount: NETWORK_STRIDE },
            random,
          ),
      );
      return (step) => (x) => getRequiredItem(getNetworkOutput(getNetwork(step), [x]), 0);
    },
  },
  recurrent: {
    label: "Recurrent network",
    sources: [
      "neural-networks/recurrent-networks/getRecurrentNetwork",
      "neural-networks/recurrent-networks/getRecurrentBackpropagation",
      "neural-networks/recurrent-networks/getSettledState",
    ],
    stepName: "stage",
    lastStep: STEPS.network,
    note: "Every neuron hears every other, so the network has to settle before it answers. Recurrent backpropagation settles the errors the same way. A line or stairs it learns well; a wave is too much for so few neurons.",
    getLearner: ({ trainingSet, getRandom }) => {
      const random = getRandom();
      const targets = getTargets(trainingSet);
      const getNetwork = createSequence<RecurrentNetwork>(
        getRecurrentNetwork(RECURRENT, random),
        (network) =>
          getTrainedNetwork(
            { network, trainingSet: targets, getGradient: getRecurrentBackpropagation },
            { ...RECURRENT_TRAINING, epochCount: NETWORK_STRIDE },
            random,
          ),
      );
      return (step) => (x) => {
        const { values } = getSettledState(getNetwork(step), [x]);
        return getRequiredItem(values, values.length - 1);
      };
    },
  },
};
