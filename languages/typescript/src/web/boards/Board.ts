import type { BoardScene } from "./BoardScene.js";

/** Shows scenes on a page, one in place of the other. */
export interface Board {
  draw(scene: BoardScene): void;
}
