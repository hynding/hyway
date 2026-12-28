import type { GridPoint } from "./GridPoint.js";

/** The points of the items in `rows` that match, row by row from the top left. */
export const getMatchingPoints = <T>(
  rows: readonly (readonly T[])[],
  isMatch: (item: T) => boolean,
): GridPoint[] => {
  const points: GridPoint[] = [];
  for (const [y, row] of rows.entries()) {
    row.forEach((item, x) => {
      if (isMatch(item)) points.push({ x, y });
    });
  }
  return points;
};
