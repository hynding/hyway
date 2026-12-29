import type { GridPoint, Rect } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";

const ONE_CELL = { width: 1, height: 1 };

/** The part of the board, in cells, that a picture covers when it is `at` a point, turning aside. */
export function getPictureBox(
  { size: { width, height } = ONE_CELL, isCentred }: BoardSprite,
  at: GridPoint,
): Rect {
  const isMiddle = isCentred === true;
  return {
    x: isMiddle ? at.x - width / 2 : at.x,
    y: isMiddle ? at.y - height / 2 : at.y,
    width,
    height,
  };
}
