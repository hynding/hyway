import type { BoardSprite } from "./BoardSprite.js";
import type { SpriteMotion } from "./SpriteMotion.js";

/** What a sprite does by itself: the first of its motions that is one, or null for a still one. */
export const findSpriteMotion = ({ motions = [] }: BoardSprite): SpriteMotion | null => {
  for (const motion of motions) if (motion !== false) return motion;
  return null;
};
