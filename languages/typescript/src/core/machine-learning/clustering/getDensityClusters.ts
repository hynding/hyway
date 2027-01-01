import { assertPositive } from "../../assertions/assertPositive.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getSquaredDistance } from "../../math/geometry/getSquaredDistance.js";
import { getFeatureCount } from "../getFeatureCount.js";
import type { DensityOptions } from "./DensityOptions.js";

/**
 * DBSCAN: crowds of samples, of any shape and number. Gives the cluster of each sample, numbered in
 * order of appearance, or null for one that stands alone. A sample on the edge of two crowds belongs
 * to the first.
 */
export const getDensityClusters = (
  samples: readonly (readonly number[])[],
  { radius, minSamples }: DensityOptions,
): (number | null)[] => {
  getFeatureCount(samples);
  assertPositive(radius, "radius");
  assertWholeNumber(minSamples, 1, "min samples");
  const clusters = samples.map((): number | null => null);
  const getNear = (index: number): number[] => {
    const sample = getRequiredItem(samples, index);
    return [...samples.keys()].filter(
      (other) => getSquaredDistance(sample, getRequiredItem(samples, other)) <= radius * radius,
    );
  };

  let clusterCount = 0;
  for (const start of samples.keys()) {
    if (clusters[start] !== null || getNear(start).length < minSamples) continue;
    clusters[start] = clusterCount;
    const reached = [start];
    for (let index = reached.pop(); index !== undefined; index = reached.pop()) {
      const near = getNear(index);
      // One on the edge of a crowd takes nobody in.
      const taken = near.length < minSamples ? [] : near.filter((at) => clusters[at] === null);
      for (const other of taken) clusters[other] = clusterCount;
      reached.push(...taken);
    }
    clusterCount++;
  }
  return clusters;
};
