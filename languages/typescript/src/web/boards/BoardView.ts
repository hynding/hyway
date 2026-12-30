import type { GridSize } from "../../core/index.js";

/** What of the plane a board lies on can be seen: its cells with `margin` more on every side. */
export interface BoardView extends GridSize {
  readonly margin: number;
}
