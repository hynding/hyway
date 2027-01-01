import { getGridPoints, type GridSize, type Vector } from "hyway/core";
import type { Mark } from "./Mark.ts";
import type { Tone } from "./Tone.ts";

/** Cells all over a scene of a size, as many as `grid` says, each in the look of its middle. */
export const getFieldMarks = (
  size: GridSize,
  grid: GridSize,
  getLook: (middle: Vector) => { readonly tone: Tone; readonly strength: number },
): Mark[] => {
  const width = size.width / grid.width;
  const height = size.height / grid.height;
  return getGridPoints(grid).map(({ x, y }) => ({
    kind: "cell",
    x: x * width,
    y: y * height,
    width,
    height,
    ...getLook({ x: (x + 1 / 2) * width, y: (y + 1 / 2) * height }),
  }));
};
