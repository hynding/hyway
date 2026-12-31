import type { GridSize } from "../../core/index.js";
import type { BoardScene } from "./BoardScene.js";

/**
 * What of the plane a board lies on can be seen, its cells with `margin` more on every side, and
 * what pointing at a place there does.
 */
export interface BoardView extends GridSize, Pick<BoardScene, "point"> {
  readonly margin: number;
}
