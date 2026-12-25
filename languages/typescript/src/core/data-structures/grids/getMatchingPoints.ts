import type { GridPoint } from "./GridPoint.js";

/** The points of the items in `rows` that match, row by row from the top left. */
export const getMatchingPoints = <T>(
  rows: readonly (readonly T[])[],
  isMatch: (item: T) => boolean,
): GridPoint[] =>
  rows.flatMap((row, y) => row.flatMap((item, x) => (isMatch(item) ? [{ x, y }] : [])));
