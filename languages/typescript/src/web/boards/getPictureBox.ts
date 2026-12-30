import type { GridPoint, GridSize, Rect } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";

/** How many cells of a picture lie to the left of and above the point it is at. */
const getBefore = (sprite: BoardSprite, { width, height }: GridSize): GridPoint => {
  if (sprite.isInCell === true) return { x: (width - 1) / 2, y: (height - 1) / 2 };
  if (sprite.isStanding === true) return { x: width / 2, y: height };
  return sprite.isCentred === true ? { x: width / 2, y: height / 2 } : { x: 0, y: 0 };
};

/**
 * The part of the board, in cells, that a picture covers when it is `at` a point, turning aside.
 * For one that is repeated across the board it is that of one copy, before it has moved.
 */
export function getPictureBox(sprite: BoardSprite, at: GridPoint): Rect {
  const { size = 1 } = sprite;
  const { width, height } = typeof size === "number" ? { width: size, height: size } : size;
  const before = getBefore(sprite, { width, height });
  return { x: at.x - before.x, y: at.y - before.y, width, height };
}
