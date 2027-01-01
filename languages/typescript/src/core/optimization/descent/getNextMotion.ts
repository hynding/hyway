import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { Motion } from "./Motion.js";

/** One step down a slope, which keeps `momentum` of the last step. */
export const getNextMotion = (
  { point, velocity }: Motion,
  gradient: readonly number[],
  { learningRate, momentum }: { readonly learningRate: number; readonly momentum: number },
): Motion => {
  if (gradient.length !== point.length) {
    throw new RangeError("the gradient must have as many numbers as the point");
  }
  const nextVelocity = gradient.map(
    (slope, index) => momentum * getRequiredItem(velocity, index) - learningRate * slope,
  );
  return {
    point: point.map((value, index) => value + getRequiredItem(nextVelocity, index)),
    velocity: nextVelocity,
  };
};
