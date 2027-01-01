import { assertBetween } from "../../assertions/assertBetween.js";
import { getChunkedItems } from "../../data-structures/arrays/getChunkedItems.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getGradientDescent } from "../../optimization/descent/getGradientDescent.js";
import { getLabelIndices } from "../getLabelIndices.js";
import { getTrainingFeatureCount } from "../getTrainingFeatureCount.js";
import type { TrainingSet } from "../TrainingSet.js";
import { getLogisticProbabilities } from "./getLogisticProbabilities.js";
import type { LinearModel } from "./LinearModel.js";
import type { LogisticRegression } from "./LogisticRegression.js";
import type { LogisticRegressionOptions } from "./LogisticRegressionOptions.js";

/** A model per row of numbers: its bias, then its weights. */
const getModels = (point: readonly number[], rowLength: number): LinearModel[] =>
  getChunkedItems(point, rowLength).map(([bias = 0, ...weights]) => ({ bias, weights }));

/**
 * Logistic regression for two labels or more (softmax regression): the chances that fit the labels
 * of the training set best, found by gradient descent from no weights at all. Features of much the
 * same size are learnt soonest.
 */
export const getLogisticRegression = <Label>(
  trainingSet: TrainingSet<Label>,
  { penalty = 0, ...options }: LogisticRegressionOptions = {},
): LogisticRegression<Label> => {
  const rowLength = getTrainingFeatureCount(trainingSet) + 1;
  assertBetween(penalty, [0, Infinity], "penalty");
  const { samples } = trainingSet;
  const { distinct: labels, indices } = getLabelIndices(trainingSet.labels);

  const getGradient = (point: readonly number[]): number[] => {
    const models = getModels(point, rowLength);
    const gradient = point.map((value, place) => (place % rowLength === 0 ? 0 : penalty * value));
    samples.forEach((sample, index) => {
      const inputs = [1, ...sample];
      getLogisticProbabilities({ labels, models }, sample).forEach((probability, label) => {
        const error = probability - (label === indices[index] ? 1 : 0);
        inputs.forEach((input, place) => {
          const at = label * rowLength + place;
          gradient[at] = getRequiredItem(gradient, at) + (error * input) / samples.length;
        });
      });
    });
    return gradient;
  };

  const start = Array.from({ length: labels.length * rowLength }, () => 0);
  const { point } = getGradientDescent({ start, getGradient }, options);
  return { labels, models: getModels(point, rowLength) };
};
