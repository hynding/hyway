import { UNLIMITED_YAML_LINE_WIDTH } from "../constants/index.js";
import { getContentShift } from "./getContentShift.js";
import type { ScalarLayout } from "./ScalarLayout.js";

const MIN_FOLD_WIDTH = 40;

/** Width a folded line may take: the line width less the indentation, but at least 40. */
export function getFoldWidth(layout: ScalarLayout): number {
  if (layout.lineWidth === UNLIMITED_YAML_LINE_WIDTH) return Infinity;
  return Math.max(
    Math.min(layout.lineWidth, MIN_FOLD_WIDTH),
    layout.lineWidth - getContentShift(layout),
  );
}
