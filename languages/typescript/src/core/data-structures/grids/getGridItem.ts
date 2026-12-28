import { getRequiredItem } from "../arrays/getRequiredItem.js";
import type { GridPoint } from "./GridPoint.js";

/** The item at `point` of `rows`; throws a RangeError when the point is outside them. */
export const getGridItem = <T>(rows: readonly (readonly T[])[], point: GridPoint): T =>
  getRequiredItem(getRequiredItem(rows, point.y), point.x);
