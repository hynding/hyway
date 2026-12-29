import type { GridPoint } from "../../core/index.js";
import { getCellDistance } from "./getCellDistance.js";

/**
 * How much of the straight way between two points lies before `point`, from 0 to 1, or null when
 * the way does not go over it.
 */
export function findReachedShare(
  { from, to }: { readonly from: GridPoint; readonly to: GridPoint },
  point: GridPoint,
): number | null {
  const length = getCellDistance(from, to);
  const before = getCellDistance(from, point);
  const isBetween = before + getCellDistance(point, to) === length;
  const isInLine = (to.x - from.x) * (point.y - from.y) === (to.y - from.y) * (point.x - from.x);
  return length > 0 && isBetween && isInLine ? before / length : null;
}
