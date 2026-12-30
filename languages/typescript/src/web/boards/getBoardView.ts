import type { BoardScene } from "./BoardScene.js";
import type { BoardView } from "./BoardView.js";

/** How many cells a scene shows, those around its board included. */
export const getBoardView = ({ size, margin = 0 }: BoardScene): BoardView => ({
  width: size.width + 2 * margin,
  height: size.height + 2 * margin,
  margin,
});
