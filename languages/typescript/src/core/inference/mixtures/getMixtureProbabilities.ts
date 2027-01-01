import { getSoftmax } from "../../math/statistics/getSoftmax.js";
import type { GaussianPart } from "./GaussianPart.js";
import { getPartLogLikelihoods } from "./getPartLogLikelihoods.js";

/** How likely the sample is to come from each part. */
export const getMixtureProbabilities = (
  parts: readonly GaussianPart[],
  sample: readonly number[],
): number[] => getPartLogLikelihoods(parts, [sample]).flatMap(getSoftmax);
