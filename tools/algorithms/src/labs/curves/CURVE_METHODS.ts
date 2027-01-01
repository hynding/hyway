import {
  getDecisionTreePrediction,
  getGradientBoosting,
  getGradientBoostingPrediction,
  getLinearPrediction,
  getLinearRegression,
  getRegressionTree,
  getRequiredItem,
  getStochasticGradientDescent,
} from "hyway/core";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { STEPS } from "./constants.ts";
import type { CurveMethod } from "./CurveMethod.ts";
import { NETWORK_METHODS } from "./NETWORK_METHODS.ts";

/** A number, its square, its cube and so on. */
const getPowers = (x: number, count: number): number[] =>
  Array.from({ length: count }, (_, index) => x ** (index + 1));

/** The methods that learn a number. */
export const CURVE_METHODS: Readonly<Record<string, CurveMethod>> = {
  powers: {
    label: "Linear regression on powers",
    sources: [
      "machine-learning/linear-models/getLinearRegression",
      "machine-learning/linear-models/getLinearPrediction",
    ],
    stepName: "powers",
    lastStep: STEPS.powers,
    note: "With one power it is a straight line; x², x³ and so on are features like any other and let it bend. A ridge keeps it from swinging.",
    getLearner: ({ trainingSet: { samples, labels }, values }) => {
      const ridge = getNumberValue(values, "ridge");
      return (count) => {
        const bent = samples.map(([x = 0]) => getPowers(x, count));
        const model = getLinearRegression({ samples: bent, labels }, ridge);
        return (x) => getLinearPrediction(model, getPowers(x, count));
      };
    },
  },
  descent: {
    label: "A line by stochastic descent",
    sources: ["optimization/descent/getStochasticGradientDescent"],
    stepName: "epoch",
    lastStep: STEPS.descent,
    note: "Linear regression again, learnt instead of solved: each sample in turn pulls the line a little towards it.",
    getLearner:
      ({ trainingSet: { samples, labels }, getRandom }) =>
      (epochCount) => {
        const getSampleGradient = (point: readonly number[], sample: number): number[] => {
          const [bias = 0, slope = 0] = point;
          const [x = 0] = getRequiredItem(samples, sample);
          const error = bias + slope * x - getRequiredItem(labels, sample);
          return [error, error * x];
        };
        const problem = { start: [0, 0], sampleCount: samples.length, getSampleGradient };
        const point = getStochasticGradientDescent(problem, { epochCount }, getRandom());
        const [bias = 0, slope = 0] = point;
        return (x) => bias + slope * x;
      },
  },
  tree: {
    label: "Regression tree",
    sources: [
      "machine-learning/decision-trees/getRegressionTree",
      "machine-learning/decision-trees/getDecisionTreePrediction",
    ],
    stepName: "depth",
    lastStep: STEPS.tree,
    note: "Each level cuts stretches in two and gives each part its mean. Deep down every sample has a step of its own.",
    getLearner:
      ({ trainingSet }) =>
      (maxDepth) => {
        const tree = getRegressionTree(trainingSet, { maxDepth });
        return (x) => getDecisionTreePrediction(tree, [x]);
      },
  },
  boosting: {
    label: "Gradient boosting",
    sources: [
      "machine-learning/boosting/getGradientBoosting",
      "machine-learning/boosting/getGradientBoostingPrediction",
    ],
    stepName: "tree",
    lastStep: STEPS.boosting,
    note: "Each small tree learns what the ones before it still have wrong, and a part of its answer is added.",
    getLearner: ({ trainingSet, values }) => {
      const learningRate = getNumberValue(values, "rate");
      return (treeCount) => {
        const options = { treeCount, learningRate, maxDepth: 2 };
        const boosting = getGradientBoosting(trainingSet, options);
        return (x) => getGradientBoostingPrediction(boosting, [x]);
      };
    },
  },
  ...NETWORK_METHODS,
};
