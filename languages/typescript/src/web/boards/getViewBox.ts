import type { GridPoint, Rect } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";
import type { BoardView } from "./BoardView.js";
import { getPictureBox } from "./getPictureBox.js";

/** The part of a `view`, in cells from its top left corner, that a picture `at` a point covers. */
export const getViewBox = (sprite: BoardSprite, at: GridPoint, { margin }: BoardView): Rect => {
  const box = getPictureBox(sprite, at);
  return { ...box, x: box.x + margin, y: box.y + margin };
};
