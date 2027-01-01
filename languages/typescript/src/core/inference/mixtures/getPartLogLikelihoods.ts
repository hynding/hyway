import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getCholeskyFactor } from "../../math/linear-algebra/getCholeskyFactor.js";
import { getDotProduct } from "../../math/linear-algebra/getDotProduct.js";
import type { GaussianPart } from "./GaussianPart.js";

/** The logarithm of how likely a part is to bring forth a sample, its share counted in. */
type LogLikelihood = (sample: readonly number[]) => number;

/** Gets ready to tell it for many samples. */
const getLogLikelihood = ({ share, mean, covariance }: GaussianPart): LogLikelihood => {
  const factor = getCholeskyFactor(covariance);
  if (factor === null) throw new RangeError("a covariance must be positive definite");
  const constant = factor.reduce(
    (sum, row, place) => sum - Math.log(getRequiredItem(row, place) * Math.sqrt(2 * Math.PI)),
    Math.log(share),
  );
  return (sample) => {
    if (sample.length !== mean.length) {
      throw new RangeError("sample must have as many features as the mixture");
    }
    // How far the sample is from the mean, in deviations along directions that vary on their own.
    const distances: number[] = [];
    factor.forEach((row, place) => {
      const distance = getRequiredItem(sample, place) - getRequiredItem(mean, place);
      const known = getDotProduct(row.slice(0, -1), distances);
      distances.push((distance - known) / getRequiredItem(row, place));
    });
    return constant - getDotProduct(distances, distances) / 2;
  };
};

/** For each sample, the logarithm of how likely each part is to bring it forth. */
export const getPartLogLikelihoods = (
  parts: readonly GaussianPart[],
  samples: readonly (readonly number[])[],
): number[][] => {
  const likelihoods = parts.map(getLogLikelihood);
  return samples.map((sample) => likelihoods.map((getLikelihood) => getLikelihood(sample)));
};
