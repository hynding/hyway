import type { Vector } from "./Vector.js";

/**
 * A velocity after it hits a flat surface that faces along `normal`, a vector of any length: as
 * fast as before, and the same as before when it was not moving into the surface.
 */
export const getBouncedVector = (velocity: Vector, normal: Vector): Vector => {
  const approach = velocity.x * normal.x + velocity.y * normal.y;
  if (approach >= 0) return velocity;
  const push = (2 * approach) / (normal.x * normal.x + normal.y * normal.y);
  return { x: velocity.x - push * normal.x, y: velocity.y - push * normal.y };
};
