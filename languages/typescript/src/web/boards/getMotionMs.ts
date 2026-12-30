import type { GridPoint } from "../../core/index.js";
import { getCellDistance } from "./getCellDistance.js";
import { SPRITE_MOTION } from "./SPRITE_MOTION.js";
import type { SpriteMotion } from "./SpriteMotion.js";

/** How long a motion of a picture `at` a cell goes on once it has begun; Infinity for one that never ends. */
export function getMotionMs(motion: SpriteMotion, at: GridPoint): number {
  if (motion.kind === "breathing") return Infinity;
  if (motion.kind !== "falling") return SPRITE_MOTION[`${motion.kind}Ms`];
  return SPRITE_MOTION.fallingMs * Math.sqrt(Math.max(1, getCellDistance(motion.from, at)));
}
