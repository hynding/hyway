import { getScaledVector } from "./getScaledVector.js";
import { getVectorLength } from "./getVectorLength.js";
import type { Vector } from "./Vector.js";

/**
 * A vector that points the same way and is at most `maxLength` long: a speed held to a limit, or
 * a place kept within a circle around 0,0. Throws a RangeError when `maxLength` is below 0.
 */
export const getLimitedVector = (vector: Vector, maxLength: number): Vector => {
  if (maxLength < 0) throw new RangeError("max length must be at least 0");
  const length = getVectorLength(vector);
  return length > maxLength ? getScaledVector(vector, maxLength / length) : vector;
};
