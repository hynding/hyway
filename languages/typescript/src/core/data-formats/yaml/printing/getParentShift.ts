import type { ScalarLayout } from "./ScalarLayout.js";

/** Spaces before the line that holds the parent collection, or -1 at the root. */
export function getParentShift(layout: ScalarLayout): number {
  return layout.level === 0 ? -1 : layout.indent * (layout.level - 1);
}
