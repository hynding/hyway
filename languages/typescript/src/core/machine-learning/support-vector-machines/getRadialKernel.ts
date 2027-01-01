import { assertPositive } from "../../assertions/assertPositive.js";
import { getEuclideanDistance } from "../../math/geometry/getEuclideanDistance.js";

/**
 * A kernel by which samples are alike when they are near: 1 in one place, and less the further apart,
 * measured in `width`s (a Gaussian). It lets a border bend.
 */
export const getRadialKernel = (
  width: number,
): ((sample: readonly number[], otherSample: readonly number[]) => number) => {
  assertPositive(width, "width");
  return (sample, otherSample) =>
    Math.exp(-((getEuclideanDistance(sample, otherSample) / width) ** 2) / 2);
};
