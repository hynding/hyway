import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getKMeans } from "../../machine-learning/clustering/getKMeans.js";
import { getTransposedMatrix } from "../../math/linear-algebra/getTransposedMatrix.js";
import { getLogSum } from "../../math/statistics/getLogSum.js";
import { getSoftmax } from "../../math/statistics/getSoftmax.js";
import type { GaussianMixture } from "./GaussianMixture.js";
import type { GaussianMixtureOptions } from "./GaussianMixtureOptions.js";
import type { GaussianPart } from "./GaussianPart.js";
import { getPartLogLikelihoods } from "./getPartLogLikelihoods.js";

type Samples = readonly (readonly number[])[];

const DEFAULT_MAX_ROUNDS = 100;
const DEFAULT_TOLERANCE = 1e-6;
/** Added to every variance, so that a part never closes in on a single sample. */
const LEAST_VARIANCE = 1e-6;

/** The part that fits the samples best when each belongs to it as much as its weight says. */
const getFittedPart = (
  samples: Samples,
  weights: readonly number[],
  known: GaussianPart | undefined,
): GaussianPart => {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  // A part that no sample belongs to stays where it is.
  if (total === 0 && known !== undefined) return { ...known, share: 0 };
  const getWeightedMean = (values: readonly number[]): number =>
    values.reduce((sum, value, index) => sum + value * getRequiredItem(weights, index), 0) / total;
  const features = getTransposedMatrix(samples);
  const mean = features.map(getWeightedMean);
  const distances = features.map((values, feature) =>
    values.map((value) => value - getRequiredItem(mean, feature)),
  );
  const covariance = distances.map((row, feature) =>
    distances.map((other, otherFeature) => {
      const products = row.map((distance, index) => distance * getRequiredItem(other, index));
      return getWeightedMean(products) + (feature === otherFeature ? LEAST_VARIANCE : 0);
    }),
  );
  return { share: total / samples.length, mean, covariance };
};

/**
 * Expectation–maximization for a mixture of bells (Gaussians): like k-means, which it starts from,
 * but the clusters may be long, tilted and of any size, and a sample may belong a little to each.
 */
export const getGaussianMixture = (
  samples: Samples,
  {
    partCount,
    maxRounds = DEFAULT_MAX_ROUNDS,
    tolerance = DEFAULT_TOLERANCE,
  }: GaussianMixtureOptions,
  random: () => number = Math.random,
): GaussianMixture => {
  assertWholeNumber(partCount, 1, "part count");
  assertWholeNumber(maxRounds, 0, "max rounds");
  const { centers, clusters } = getKMeans(samples, { clusterCount: partCount }, random);
  let parts = centers.map((mean, part) => {
    const weights = clusters.map((cluster) => (cluster === part ? 1 : 0));
    const covariance = mean.map((_value, row) =>
      mean.map((_other, column) => (row === column ? 1 : 0)),
    );
    return getFittedPart(samples, weights, { share: 0, mean, covariance });
  });
  let logLikelihood = -Infinity;
  for (let round = 0; round < maxRounds; round++) {
    const likelihoods = getPartLogLikelihoods(parts, samples);
    const belongings = getTransposedMatrix(likelihoods.map(getSoftmax));
    const next = likelihoods.map(getLogSum).reduce((sum, value) => sum + value, 0);
    const gain = next - logLikelihood;
    logLikelihood = next;
    const known = parts;
    parts = belongings.map((weights, part) => getFittedPart(samples, weights, known[part]));
    if (gain <= tolerance) return { parts, logLikelihood, isSettled: true };
  }
  return { parts, logLikelihood, isSettled: false };
};
