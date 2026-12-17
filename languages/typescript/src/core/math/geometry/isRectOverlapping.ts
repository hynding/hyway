import type { Rect } from "./Rect.js";

/** True when two rectangles share some area; rectangles that only touch at an edge do not overlap. */
export const isRectOverlapping = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
