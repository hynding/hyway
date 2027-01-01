import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getEuclideanDistance } from "../../math/geometry/getEuclideanDistance.js";
import { getFeatureCount } from "../getFeatureCount.js";
import type { ClusterLinkage } from "./ClusterLinkage.js";
import type { ClusterMerge } from "./ClusterMerge.js";

/** A cluster that has not been merged yet. */
interface Cluster {
  readonly number: number;
  readonly size: number;
  /** How far it is from each cluster before it in the list. */
  readonly distances: readonly number[];
}

interface Side {
  readonly distance: number;
  readonly size: number;
}

/** How far a cluster is from the union of two others. */
const LINKED_DISTANCES: Readonly<Record<ClusterLinkage, (first: Side, second: Side) => number>> = {
  single: (first, second) => Math.min(first.distance, second.distance),
  complete: (first, second) => Math.max(first.distance, second.distance),
  average: (first, second) =>
    (first.distance * first.size + second.distance * second.size) / (first.size + second.size),
};

/** The places of the two nearest clusters, the earlier first; the first of equals. */
const getNearestPair = (
  clusters: readonly Cluster[],
): { first: number; second: number; distance: number } => {
  let nearest = { first: 0, second: 1, distance: Infinity };
  clusters.forEach(({ distances }, second) => {
    distances.forEach((distance, first) => {
      if (distance < nearest.distance) nearest = { first, second, distance };
    });
  });
  return nearest;
};

const getDistance = (clusters: readonly Cluster[], place: number, other: number): number =>
  getRequiredItem(
    getRequiredItem(clusters, Math.max(place, other)).distances,
    Math.min(place, other),
  );

/**
 * Hierarchical clustering: starts with each sample on its own and joins the two nearest clusters,
 * over and over, until one is left. Gives the merges in order; `getMergedClusters` cuts them off at
 * a number of clusters.
 */
export const getClusterMerges = (
  samples: readonly (readonly number[])[],
  linkage: ClusterLinkage = "average",
): ClusterMerge[] => {
  getFeatureCount(samples);
  const getLinkedDistance = LINKED_DISTANCES[linkage];
  const merges: ClusterMerge[] = [];
  let clusters = samples.map((sample, number): Cluster => {
    const distances = samples.slice(0, number).map((other) => getEuclideanDistance(sample, other));
    return { number, size: 1, distances };
  });
  while (clusters.length > 1) {
    const { first, second, distance } = getNearestPair(clusters);
    const firstCluster = getRequiredItem(clusters, first);
    const secondCluster = getRequiredItem(clusters, second);
    const size = firstCluster.size + secondCluster.size;
    const before = clusters;
    const rest = [...clusters.keys()].filter((place) => place !== first && place !== second);
    const distances = rest.map((place) =>
      getLinkedDistance(
        { distance: getDistance(before, place, first), size: firstCluster.size },
        { distance: getDistance(before, place, second), size: secondCluster.size },
      ),
    );
    merges.push({ first: firstCluster.number, second: secondCluster.number, distance, size });
    // The new cluster goes last, so the list stays in order of number.
    clusters = rest.map((place) => {
      const cluster = getRequiredItem(before, place);
      const kept = cluster.distances.filter((_, other) => other !== first && other !== second);
      return { ...cluster, distances: kept };
    });
    clusters.push({ number: samples.length + merges.length - 1, size, distances });
  }
  return merges;
};
