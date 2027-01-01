import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import type { DecisionTreeOptions } from "./DecisionTreeOptions.js";

const DEFAULT_MAX_DEPTH = 10;
const DEFAULT_MIN_SAMPLES_SPLIT = 2;

/**
 * The options with their defaults filled in for samples of `totalFeatures` features; throws a
 * RangeError naming the first option outside its range.
 */
export const getDecisionTreeSettings = (
  options: DecisionTreeOptions,
  totalFeatures: number,
): Required<DecisionTreeOptions> => {
  const settings = {
    maxDepth: options.maxDepth ?? DEFAULT_MAX_DEPTH,
    minSamplesSplit: options.minSamplesSplit ?? DEFAULT_MIN_SAMPLES_SPLIT,
    featureCount: options.featureCount ?? totalFeatures,
  };
  assertWholeNumber(settings.maxDepth, 0, "max depth");
  assertWholeNumber(settings.minSamplesSplit, 2, "min samples split");
  const { featureCount } = settings;
  if (!Number.isInteger(featureCount) || featureCount < 1 || featureCount > totalFeatures) {
    throw new RangeError("feature count must be between 1 and the number of features");
  }
  return settings;
};
