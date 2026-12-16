import type { GridPoint } from "./getSteppedPoint.js";

/** Wraps a point around the grid edges (torus). */
export const getWrappedPoint = (point: GridPoint, width: number, height: number): GridPoint => ({
  x: ((point.x % width) + width) % width,
  y: ((point.y % height) + height) % height,
});
