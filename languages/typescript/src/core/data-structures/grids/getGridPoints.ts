import type { GridPoint } from "./GridPoint.js";
import type { GridSize } from "./GridSize.js";

/** Every point of a grid of `size`, row by row from the top left. */
export const getGridPoints = ({ width, height }: GridSize): GridPoint[] => {
  const points: GridPoint[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) points.push({ x, y });
  }
  return points;
};
