import { getFeatureCount } from "./getFeatureCount.js";
import type { TrainingSet } from "./TrainingSet.js";

/** The number of features of a training set; throws a RangeError when it cannot be learnt from. */
export const getTrainingFeatureCount = ({ samples, labels }: TrainingSet<unknown>): number => {
  const featureCount = getFeatureCount(samples);
  if (labels.length !== samples.length) {
    throw new RangeError("samples and labels must have the same length");
  }
  return featureCount;
};
