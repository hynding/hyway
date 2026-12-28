import type { GridPoint } from "@/core/data-structures/grids/GridPoint";

/** Writes points as "x,y x,y". */
export const formatPoints = (points: readonly GridPoint[]): string =>
  points.map(({ x, y }) => `${x},${y}`).join(" ");
