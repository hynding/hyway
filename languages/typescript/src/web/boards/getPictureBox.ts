import type { GridPoint, Rect } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";

/**
 * The part of the board, in cells, that a picture covers when it is `at` a point, turning aside.
 * For one that is repeated across the board it is that of one copy, before it has moved.
 */
export function getPictureBox(
  { size = 1, isCentred, isStanding }: BoardSprite,
  at: GridPoint,
): Rect {
  const { width, height } = typeof size === "number" ? { width: size, height: size } : size;
  const isMiddle = isCentred === true;
  const top = isMiddle ? at.y - height / 2 : at.y;
  return {
    x: isMiddle || isStanding === true ? at.x - width / 2 : at.x,
    y: isStanding === true ? at.y - height : top,
    width,
    height,
  };
}
