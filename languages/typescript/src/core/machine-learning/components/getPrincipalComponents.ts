import { assertBetween } from "../../assertions/assertBetween.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getDotProduct } from "../../math/linear-algebra/getDotProduct.js";
import { getSymmetricEigenpairs } from "../../math/linear-algebra/getSymmetricEigenpairs.js";
import { getTransposedMatrix } from "../../math/linear-algebra/getTransposedMatrix.js";
import { getCentredValues } from "../../math/statistics/getCentredValues.js";
import { getMean } from "../../math/statistics/getMean.js";
import { getFeatureCount } from "../getFeatureCount.js";
import type { PrincipalComponents } from "./PrincipalComponents.js";

/**
 * Principal component analysis: the `componentCount` directions in which the samples vary most.
 * `getProjectedSample` tells where a sample is along them, which says most of it in fewer numbers.
 */
export const getPrincipalComponents = (
  samples: readonly (readonly number[])[],
  componentCount: number,
): PrincipalComponents => {
  const featureCount = getFeatureCount(samples);
  assertWholeNumber(componentCount, 1, "component count");
  assertBetween(componentCount, [1, featureCount], "component count");
  const features = getTransposedMatrix(samples);
  const centred = features.map(getCentredValues);
  const covariances = centred.map((feature) =>
    centred.map((other) => getDotProduct(feature, other) / samples.length),
  );
  const pairs = getSymmetricEigenpairs(covariances).slice(0, componentCount);
  return {
    means: features.map(getMean),
    components: pairs.map(({ vector }) => vector),
    variances: pairs.map(({ value }) => value),
  };
};
