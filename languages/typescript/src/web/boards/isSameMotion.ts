import type { BoardSprite } from "./BoardSprite.js";
import { findSpriteMotion } from "./findSpriteMotion.js";

/**
 * What two motions that are the same are written as alike. A picture that freezes, or has, does not
 * begin again for being told to wait less.
 */
const getMotionText = (sprite: BoardSprite): string => {
  const motion = findSpriteMotion(sprite);
  return motion?.kind === "freezing" ? motion.kind : JSON.stringify(motion);
};

/** Whether two sprites do the same by themselves. */
export const isSameMotion = (one: BoardSprite, other: BoardSprite): boolean =>
  getMotionText(one) === getMotionText(other);
