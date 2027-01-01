import {
  getAdaBoost,
  getAdaBoostPrediction,
  getDecisionTree,
  getDecisionTreePrediction,
  getRandomForest,
  getRandomForestPrediction,
} from "hyway/core";
import type { ClassMethod } from "./ClassMethod.ts";
import { STEPS } from "./constants.ts";

/** The methods that are made of decision trees. */
export const TREE_METHODS: Readonly<Record<string, ClassMethod>> = {
  tree: {
    label: "Decision tree",
    sources: [
      "machine-learning/decision-trees/getDecisionTree",
      "machine-learning/decision-trees/getDecisionTreePrediction",
    ],
    stepName: "depth",
    lastStep: STEPS.tree,
    note: "Each level asks one more question about one feature. A deep tree gets every sample it learnt from right, strays included.",
    getLearner:
      ({ trainingSet }) =>
      (maxDepth) => {
        const tree = getDecisionTree(trainingSet, { maxDepth });
        return { getLabel: (sample) => getDecisionTreePrediction(tree, sample) };
      },
  },
  forest: {
    label: "Random forest",
    sources: [
      "machine-learning/random-forests/getRandomForest",
      "machine-learning/random-forests/getRandomForestPrediction",
    ],
    stepName: "tree",
    lastStep: STEPS.forest,
    note: "Many deep trees, each grown from other samples by chance, vote. Together they stray less than any of them.",
    getLearner:
      ({ trainingSet, getRandom }) =>
      (treeCount) => {
        const forest = getRandomForest(trainingSet, { treeCount }, getRandom());
        return { getLabel: (sample) => getRandomForestPrediction(forest, sample) };
      },
  },
  boosting: {
    label: "AdaBoost",
    sources: [
      "machine-learning/boosting/getAdaBoost",
      "machine-learning/boosting/getAdaBoostPrediction",
    ],
    stepName: "tree",
    lastStep: STEPS.boosting,
    note: "Each tree asks two questions at most and minds the samples most that the ones before it got wrong.",
    getLearner:
      ({ trainingSet }) =>
      (treeCount) => {
        const boost = getAdaBoost(trainingSet, { treeCount, maxDepth: 2 });
        return {
          getLabel: (sample) => getAdaBoostPrediction(boost, sample),
          findings: [["Trees it stopped at", boost.voters.length.toString()]],
        };
      },
  },
};
