import type { GridPoint } from "./GridPoint.js";

export const isPointInGrid = (point: GridPoint, width: number, height: number): boolean =>
  point.x >= 0 && point.y >= 0 && point.x < width && point.y < height;
