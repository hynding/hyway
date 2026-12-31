import type { Vector } from "./Vector.js";

/** A vector made `scale` times as long; one below 0 turns it around. */
export const getScaledVector = (vector: Vector, scale: number): Vector => ({
  x: vector.x * scale,
  y: vector.y * scale,
});
