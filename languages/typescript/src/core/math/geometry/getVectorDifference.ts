import type { Vector } from "./Vector.js";

/** The way to `vector` from `otherVector`. */
export const getVectorDifference = (vector: Vector, otherVector: Vector): Vector => ({
  x: vector.x - otherVector.x,
  y: vector.y - otherVector.y,
});
