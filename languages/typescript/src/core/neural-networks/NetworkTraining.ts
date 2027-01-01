import type { TrainingSet } from "../machine-learning/TrainingSet.js";

/** What a network is to learn. */
export interface NetworkTraining<Network> {
  readonly network: Network;
  /** Samples, and what the outputs should be for each. */
  readonly trainingSet: TrainingSet<readonly number[]>;
  /** How fast the cost of a sample grows with each weight: the backpropagation of its kind. */
  readonly getGradient: (
    network: Network,
    sample: readonly number[],
    target: readonly number[],
  ) => readonly number[];
}
