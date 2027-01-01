import { getMean } from "../../math/statistics/getMean.js";
import { getVariance } from "../../math/statistics/getVariance.js";
import { getTransposedMatrix } from "../../math/linear-algebra/getTransposedMatrix.js";
import { getLabelIndices } from "../getLabelIndices.js";
import { getTrainingFeatureCount } from "../getTrainingFeatureCount.js";
import type { TrainingSet } from "../TrainingSet.js";
import type { NaiveBayesClass } from "./NaiveBayesClass.js";

/** Added to every variance, so that a feature that never varies divides nothing by 0. */
const LEAST_VARIANCE = 1e-9;

/**
 * Gaussian naive Bayes: what is usual for the samples of each label, as if its features had nothing
 * to do with one another. One class per label, in order of first appearance.
 */
export const getNaiveBayes = <Label>(trainingSet: TrainingSet<Label>): NaiveBayesClass<Label>[] => {
  getTrainingFeatureCount(trainingSet);
  const { samples } = trainingSet;
  const { distinct, indices } = getLabelIndices(trainingSet.labels);
  return distinct.map((label, place) => {
    const own = samples.filter((_, index) => indices[index] === place);
    const features = getTransposedMatrix(own);
    return {
      label,
      share: own.length / samples.length,
      means: features.map(getMean),
      variances: features.map((values) => getVariance(values) + LEAST_VARIANCE),
    };
  });
};
