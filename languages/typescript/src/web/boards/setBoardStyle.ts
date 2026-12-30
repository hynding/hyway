import type { BoardScene } from "./BoardScene.js";
import type { BoardView } from "./BoardView.js";

/**
 * Leaves touches of a board to its pictures where one hears swipes, and to the page otherwise, and
 * tells the page's styles the board's shape as `--board-shape`: how many times as wide as high it is.
 */
export const setBoardStyle = (
  { style }: HTMLElement,
  { sprites }: BoardScene,
  { width, height }: BoardView,
): void => {
  style.touchAction = sprites.some(({ swipe }) => swipe !== undefined) ? "none" : "";
  style.setProperty("--board-shape", `${width} / ${height}`);
};
