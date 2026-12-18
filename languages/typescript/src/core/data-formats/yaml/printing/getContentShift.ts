import type { ScalarLayout } from "./ScalarLayout.js";

/** Spaces before the string's content lines. */
export function getContentShift(layout: ScalarLayout): number {
  return layout.indent * Math.max(1, layout.level);
}
