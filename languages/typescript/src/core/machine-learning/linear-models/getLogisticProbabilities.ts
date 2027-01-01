import { getSoftmax } from "../../math/statistics/getSoftmax.js";
import { getLinearPrediction } from "./getLinearPrediction.js";
import type { LogisticRegression } from "./LogisticRegression.js";

/** How likely each label is for the sample, in the order of the regression's labels. */
export const getLogisticProbabilities = (
  { models }: LogisticRegression<unknown>,
  sample: readonly number[],
): number[] => getSoftmax(models.map((model) => getLinearPrediction(model, sample)));
