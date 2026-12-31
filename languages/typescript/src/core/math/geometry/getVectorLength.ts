import type { Vector } from "./Vector.js";

/**
 * How long a vector is. It is the root of the squares and not `Math.hypot`, whose last digit
 * differs from one engine to the next.
 */
export const getVectorLength = (vector: Vector): number =>
  Math.sqrt(vector.x * vector.x + vector.y * vector.y);
