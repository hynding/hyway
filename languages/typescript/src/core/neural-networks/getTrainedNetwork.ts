import { getRequiredItem } from "../data-structures/arrays/getRequiredItem.js";
import { getTrainingFeatureCount } from "../machine-learning/getTrainingFeatureCount.js";
import { getStochasticGradientDescent } from "../optimization/descent/getStochasticGradientDescent.js";
import type { StochasticDescentOptions } from "../optimization/descent/StochasticDescentOptions.js";
import type { NetworkTraining } from "./NetworkTraining.js";

/** A network of either kind after it learnt, by stochastic gradient descent on its weights. */
export const getTrainedNetwork = <Network extends { readonly weights: readonly number[] }>(
  { network, trainingSet, getGradient }: NetworkTraining<Network>,
  options: StochasticDescentOptions = {},
  random: () => number = Math.random,
): Network => {
  getTrainingFeatureCount(trainingSet);
  const { samples, labels } = trainingSet;
  const problem = {
    start: network.weights,
    sampleCount: samples.length,
    getSampleGradient: (weights: readonly number[], index: number): readonly number[] =>
      getGradient(
        { ...network, weights },
        getRequiredItem(samples, index),
        getRequiredItem(labels, index),
      ),
  };
  return { ...network, weights: getStochasticGradientDescent(problem, options, random) };
};
