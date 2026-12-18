import type { DecisionTree } from "@/core/machine-learning/decision-trees/DecisionTree";
import type { IsolationForest } from "@/core/machine-learning/isolation-forests/IsolationForest";
import type { RandomForest } from "@/core/machine-learning/random-forests/RandomForest";

/** Scenario state for the sampling, statistics and machine learning steps. */
export interface MachineLearningState {
  /** The random numbers the scenario gave, or its seeded random. */
  random: () => number;
  samples: number[][];
  labels: string[];
  picked: string[];
  tree: DecisionTree<string> | undefined;
  forest: RandomForest<string> | undefined;
  isolationForest: IsolationForest | undefined;
}

/** A fresh state whose random fails until a scenario gives random numbers or a seed. */
export const getMachineLearningState = (): MachineLearningState => ({
  random: () => {
    throw new Error("no random: add a step that gives random numbers or a seed");
  },
  samples: [],
  labels: [],
  picked: [],
  tree: undefined,
  forest: undefined,
  isolationForest: undefined,
});

/** The message of the error `action` throws; fails when it does not throw. */
export const getThrownMessage = (action: () => unknown): string => {
  try {
    action();
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error("expected a failure, but it succeeded");
};
