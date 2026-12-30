import type { Rect } from "../../core/index.js";

/**
 * Where the first copy of a picture that is repeated across the board begins, in cells: at the
 * board's left edge, or less than its width before it. `box` is that of one copy and `scrolledBy`
 * how far to the left it has moved.
 */
export function getScrolledStart({ x, width }: Rect, scrolledBy: number): number {
  const before = (scrolledBy - x) % width;
  if (before === 0) return 0;
  return before > 0 ? -before : -before - width;
}
