import type { Vector } from "./Vector.js";

/** Two vectors one after the other: a place moved by a step. */
export const getVectorSum = (vector: Vector, otherVector: Vector): Vector => ({
  x: vector.x + otherVector.x,
  y: vector.y + otherVector.y,
});
