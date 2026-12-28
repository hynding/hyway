import type { GridPoint } from "./GridPoint.js";
import type { GridSize } from "./GridSize.js";

/** Every point of a grid of `size`, row by row from the top left. */
export const getGridPoints = ({ width, height }: GridSize): GridPoint[] =>
  Array.from({ length: width * height }, (_, place) => ({
    x: place % width,
    y: Math.floor(place / width),
  }));
