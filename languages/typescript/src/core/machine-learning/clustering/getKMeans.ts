import { assertBetween } from "../../assertions/assertBetween.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRandomItem } from "../../data-structures/arrays/getRandomItem.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getWeightedIndex } from "../../data-structures/arrays/getWeightedIndex.js";
import { getNearestIndex } from "../../math/geometry/getNearestIndex.js";
import { getSquaredDistance } from "../../math/geometry/getSquaredDistance.js";
import { getTransposedMatrix } from "../../math/linear-algebra/getTransposedMatrix.js";
import { getMean } from "../../math/statistics/getMean.js";
import { getFeatureCount } from "../getFeatureCount.js";
import type { KMeans } from "./KMeans.js";
import type { KMeansOptions } from "./KMeansOptions.js";

type Samples = readonly (readonly number[])[];

const DEFAULT_MAX_ROUNDS = 100;

/** Samples to start from, far apart: each next one the likelier, the further from those so far. */
const getFirstCenters = (samples: Samples, count: number, random: () => number): Samples => {
  const centers = [getRandomItem(samples, random) ?? []];
  let distances = samples.map(() => Infinity);
  while (centers.length < count) {
    const newest = getRequiredItem(centers, centers.length - 1);
    distances = distances.map((distance, index) =>
      Math.min(distance, getSquaredDistance(getRequiredItem(samples, index), newest)),
    );
    // With every sample on a center already, the first one serves again.
    centers.push(getRequiredItem(samples, getWeightedIndex(distances, random) ?? 0));
  }
  return centers;
};

const getClusters = (samples: Samples, centers: Samples): number[] =>
  samples.map((sample) => getNearestIndex(centers, sample) ?? 0);

/** Each center in the middle of its samples; one without any stays where it is. */
const getMovedCenters = (
  samples: Samples,
  centers: Samples,
  clusters: readonly number[],
): Samples => {
  const groups = centers.map((): (readonly number[])[] => []);
  samples.forEach((sample, index) => {
    getRequiredItem(groups, getRequiredItem(clusters, index)).push(sample);
  });
  return groups.map((group, cluster) =>
    group.length === 0
      ? getRequiredItem(centers, cluster)
      : getTransposedMatrix(group).map(getMean),
  );
};

/**
 * K-means: puts the samples in clusters, each around a center, so that they are as near to their
 * centers as can be. Starts from samples drawn far apart (k-means++), then puts samples and centers
 * right by turns until nothing changes. Another start may end better: the lowest cost wins.
 */
export const getKMeans = (
  samples: Samples,
  { clusterCount, maxRounds = DEFAULT_MAX_ROUNDS }: KMeansOptions,
  random: () => number = Math.random,
): KMeans => {
  getFeatureCount(samples);
  assertWholeNumber(clusterCount, 1, "cluster count");
  assertBetween(clusterCount, [1, samples.length], "cluster count");
  let centers = getFirstCenters(samples, clusterCount, random);
  let clusters = getClusters(samples, centers);
  let isSettled = false;
  for (let round = 0; round < maxRounds && !isSettled; round++) {
    centers = getMovedCenters(samples, centers, clusters);
    const next = getClusters(samples, centers);
    isSettled = next.every((cluster, index) => cluster === clusters[index]);
    clusters = next;
  }
  const cost = samples.reduce((sum, sample, index) => {
    const center = getRequiredItem(centers, getRequiredItem(clusters, index));
    return sum + getSquaredDistance(sample, center);
  }, 0);
  return { centers, clusters, cost, isSettled };
};
