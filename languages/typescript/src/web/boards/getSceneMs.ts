import type { BoardScene } from "./BoardScene.js";
import { findSpriteMotion } from "./findSpriteMotion.js";
import { getMotionMs } from "./getMotionMs.js";

/**
 * How many milliseconds the motions of a scene's pictures take until the last has ended; 0 when
 * none moves. One that never ends does not count.
 */
export function getSceneMs({ sprites }: BoardScene): number {
  const ends = sprites.map((sprite) => {
    const motion = findSpriteMotion(sprite);
    if (motion === null || motion.kind === "breathing") return 0;
    return (motion.after ?? 0) + getMotionMs(motion, sprite.at);
  });
  return Math.max(0, ...ends);
}
