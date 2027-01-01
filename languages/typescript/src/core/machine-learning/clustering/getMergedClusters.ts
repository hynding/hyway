import { assertBetween } from "../../assertions/assertBetween.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getLabelIndices } from "../getLabelIndices.js";
import type { ClusterMerge } from "./ClusterMerge.js";

/**
 * The cluster of each sample when only as many of the merges are made as leave `clusterCount`
 * clusters, numbered in order of appearance.
 */
export const getMergedClusters = (
  merges: readonly ClusterMerge[],
  clusterCount: number,
): number[] => {
  const sampleCount = merges.length + 1;
  assertWholeNumber(clusterCount, 1, "cluster count");
  assertBetween(clusterCount, [1, sampleCount], "cluster count");
  const made = merges.slice(0, sampleCount - clusterCount);
  // From the last merge back, each cluster learns which one it ended up in.
  const ends = Array.from({ length: sampleCount + made.length }, (_, number) => number);
  for (const [place, { first, second }] of [...made.entries()].reverse()) {
    const end = getRequiredItem(ends, sampleCount + place);
    ends[first] = end;
    ends[second] = end;
  }
  return getLabelIndices(ends.slice(0, sampleCount)).indices;
};
