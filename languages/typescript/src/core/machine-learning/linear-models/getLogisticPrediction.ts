import { getHighestIndex } from "../../data-structures/arrays/getHighestIndex.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getLogisticProbabilities } from "./getLogisticProbabilities.js";
import type { LogisticRegression } from "./LogisticRegression.js";

/** The likeliest label for the sample, the first of equally likely ones. */
export const getLogisticPrediction = <Label>(
  regression: LogisticRegression<Label>,
  sample: readonly number[],
): Label =>
  getRequiredItem(
    regression.labels,
    getHighestIndex(getLogisticProbabilities(regression, sample)) ?? 0,
  );
