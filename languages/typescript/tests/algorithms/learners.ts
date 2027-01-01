import { getAdaBoost } from "@/core/machine-learning/boosting/getAdaBoost";
import { getAdaBoostPrediction } from "@/core/machine-learning/boosting/getAdaBoostPrediction";
import { getGradientBoosting } from "@/core/machine-learning/boosting/getGradientBoosting";
import { getGradientBoostingPrediction } from "@/core/machine-learning/boosting/getGradientBoostingPrediction";
import { getDecisionTreePrediction } from "@/core/machine-learning/decision-trees/getDecisionTreePrediction";
import { getRegressionTree } from "@/core/machine-learning/decision-trees/getRegressionTree";
import { getLinearPrediction } from "@/core/machine-learning/linear-models/getLinearPrediction";
import { getLinearRegression } from "@/core/machine-learning/linear-models/getLinearRegression";
import { getLogisticPrediction } from "@/core/machine-learning/linear-models/getLogisticPrediction";
import { getLogisticProbabilities } from "@/core/machine-learning/linear-models/getLogisticProbabilities";
import { getLogisticRegression } from "@/core/machine-learning/linear-models/getLogisticRegression";
import { getNaiveBayes } from "@/core/machine-learning/naive-bayes/getNaiveBayes";
import { getNaiveBayesPrediction } from "@/core/machine-learning/naive-bayes/getNaiveBayesPrediction";
import { getNaiveBayesProbabilities } from "@/core/machine-learning/naive-bayes/getNaiveBayesProbabilities";
import { getNearestNeighbourPrediction } from "@/core/machine-learning/nearest-neighbours/getNearestNeighbourPrediction";
import { getRadialKernel } from "@/core/machine-learning/support-vector-machines/getRadialKernel";
import { getSupportVectorMachine } from "@/core/machine-learning/support-vector-machines/getSupportVectorMachine";
import { getSupportVectorPrediction } from "@/core/machine-learning/support-vector-machines/getSupportVectorPrediction";
import type { TrainingSet } from "@/core/machine-learning/TrainingSet";
import { getTreeText } from "../machine-learning/parsing";
import { getNumbersText, getRoundedText } from "./parsing";

type Sample = readonly number[];

/** What a scenario asks of a model, as text. */
interface Learner {
  readonly predict: (sample: Sample) => string;
  readonly getProbabilities?: (sample: Sample) => number[];
  readonly model?: string;
}

type Options = Readonly<Record<string, number>>;

const getNumberLabels = ({ samples, labels }: TrainingSet<string>): TrainingSet<number> => ({
  samples,
  labels: labels.map((label) => (label === "extra" ? 0 : Number(label))),
});

const learnByLinearRegression = (set: TrainingSet<string>, options: Options): Learner => {
  const model = getLinearRegression(getNumberLabels(set), options.ridge);
  return {
    predict: (sample) => getRoundedText(getLinearPrediction(model, sample)),
    model: `weights ${getNumbersText(model.weights)} bias ${getRoundedText(model.bias)}`,
  };
};

const learnByLogisticRegression = (set: TrainingSet<string>, options: Options): Learner => {
  const regression = getLogisticRegression(set, options);
  return {
    predict: (sample) => getLogisticPrediction(regression, sample),
    getProbabilities: (sample) => getLogisticProbabilities(regression, sample),
  };
};

const learnBySupportVectorMachine = (
  set: TrainingSet<string>,
  { width, ...options }: Options,
): Learner => {
  const machine =
    width === undefined
      ? getSupportVectorMachine(set, options)
      : getSupportVectorMachine(set, options, getRadialKernel(width));
  const vectors = machine.vectors.map(
    ({ sample, weight }) => `${getNumbersText(sample)} x ${getRoundedText(weight)}`,
  );
  return {
    predict: (sample) => getSupportVectorPrediction(machine, sample),
    model: [...vectors, `bias ${getRoundedText(machine.bias)}`].join("; "),
  };
};

const learnByNaiveBayes = (set: TrainingSet<string>): Learner => {
  const classes = getNaiveBayes(set);
  return {
    predict: (sample) => getNaiveBayesPrediction(classes, sample),
    getProbabilities: (sample) => getNaiveBayesProbabilities(classes, sample),
  };
};

const learnByRegressionTree = (set: TrainingSet<string>, options: Options): Learner => {
  const tree = getRegressionTree(getNumberLabels(set), options);
  return {
    predict: (sample) => getRoundedText(getDecisionTreePrediction(tree, sample)),
    model: getTreeText(tree),
  };
};

const learnByAdaBoost = (set: TrainingSet<string>, options: Options): Learner => {
  const boost = getAdaBoost(set, options);
  return {
    predict: (sample) => getAdaBoostPrediction(boost, sample),
    model: boost.voters
      .map(({ tree, say }) => `${getTreeText(tree)} x ${getRoundedText(say)}`)
      .join("; "),
  };
};

const learnByGradientBoosting = (set: TrainingSet<string>, options: Options): Learner => {
  const boosting = getGradientBoosting(getNumberLabels(set), options);
  return { predict: (sample) => getRoundedText(getGradientBoostingPrediction(boosting, sample)) };
};

/** Every way to learn, by its canonical name. */
export const LEARNERS: Readonly<
  Record<string, (set: TrainingSet<string>, options: Options) => Learner>
> = {
  "linear regression": learnByLinearRegression,
  "logistic regression": learnByLogisticRegression,
  "support vector machine": learnBySupportVectorMachine,
  "nearest neighbours": (set, { count = 1 }) => ({
    predict: (sample) => getNearestNeighbourPrediction(set, sample, count),
  }),
  "naive bayes": learnByNaiveBayes,
  "regression tree": learnByRegressionTree,
  "ada boost": learnByAdaBoost,
  "gradient boosting": learnByGradientBoosting,
};
