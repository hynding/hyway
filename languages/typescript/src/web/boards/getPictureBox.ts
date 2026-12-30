import type { GridPoint, Rect } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";

/** The part of the board, in cells, that a picture covers when it is `at` a point, turning aside. */
export function getPictureBox({ size = 1, isCentred }: BoardSprite, at: GridPoint): Rect {
  const { width, height } = typeof size === "number" ? { width: size, height: size } : size;
  const isMiddle = isCentred === true;
  return {
    x: isMiddle ? at.x - width / 2 : at.x,
    y: isMiddle ? at.y - height / 2 : at.y,
    width,
    height,
  };
}
