import type { GridPoint } from "@/core/data-structures/grids/GridPoint";

/** Reads points written as "x,y x,y". */
export const parsePoints = (text: string): GridPoint[] =>
  text
    .split(" ")
    .filter((point) => point !== "")
    .map((point) => {
      const [x = 0, y = 0] = point.split(",").map(Number);
      return { x, y };
    });
