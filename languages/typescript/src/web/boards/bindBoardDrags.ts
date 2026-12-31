import type { BoardStage } from "./BoardStage.js";
import type { BoardView } from "./BoardView.js";
import { bindBoardPointing } from "./bindBoardPointing.js";
import { bindBoardSwipes } from "./bindBoardSwipes.js";

/** Has the scene on `root` hear where the player points, and the pictures of `stage` swipes. */
export const bindBoardDrags = (
  root: HTMLElement,
  stage: BoardStage,
  getView: () => BoardView,
): void => {
  bindBoardPointing(root, getView);
  bindBoardSwipes(root, stage, getView);
};
