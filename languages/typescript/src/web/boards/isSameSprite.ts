import type { Rect } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";
import { findSpriteMotion } from "./findSpriteMotion.js";
import { getPictureBox } from "./getPictureBox.js";

const isSameBox = (one: Rect, other: Rect): boolean =>
  one.x === other.x &&
  one.y === other.y &&
  one.width === other.width &&
  one.height === other.height;

/** Whether two sprites show the same part of their pictures. */
const isSamePart = (one: BoardSprite, other: BoardSprite): boolean =>
  one.scrolledBy === other.scrolledBy &&
  one.frame?.index === other.frame?.index &&
  one.frame?.count === other.frame?.count;

/**
 * What two motions that are the same are written as alike. A picture that freezes, or has, does not
 * begin again for being told to wait less.
 */
const getMotionText = (sprite: BoardSprite): string => {
  const motion = findSpriteMotion(sprite);
  return motion?.kind === "freezing" ? motion.kind : JSON.stringify(motion);
};

/** Whether two sprites look the same and do the same by themselves. */
export const isSameSprite = (one: BoardSprite, other: BoardSprite): boolean =>
  one.url === other.url &&
  one.turn === other.turn &&
  one.opacity === other.opacity &&
  one.name === other.name &&
  isSamePart(one, other) &&
  JSON.stringify(one.blanks) === JSON.stringify(other.blanks) &&
  getMotionText(one) === getMotionText(other) &&
  isSameBox(getPictureBox(one, one.at), getPictureBox(other, other.at));
