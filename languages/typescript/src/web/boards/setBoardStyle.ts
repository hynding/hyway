import type { BoardScene } from "./BoardScene.js";
import type { BoardView } from "./BoardView.js";

/**
 * Leaves touches of a board to the game where pointing at it does something or a picture hears
 * swipes, and to the page otherwise, and tells the page's styles the board's shape as
 * `--board-shape`: how many times as wide as high it is.
 */
export const setBoardStyle = (
  { style }: HTMLElement,
  { sprites, point }: BoardScene,
  { width, height }: BoardView,
): void => {
  const isTouched = point !== undefined || sprites.some(({ swipe }) => swipe !== undefined);
  style.touchAction = isTouched ? "none" : "";
  style.setProperty("--board-shape", `${width} / ${height}`);
};
