import { getAnimationFrame } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";
import { getRequiredPose } from "./getRequiredPose.js";
import type { PosedPicture } from "./PosedPicture.js";

/**
 * The frame of a picture that shows once it has been in a pose for some ticks: a sprite's `frame`. A
 * picture without poses shows its first in each of them. Throws a RangeError for a pose that
 * a picture with others does not have.
 */
export function getPosedFrame(
  picture: PosedPicture,
  pose: string,
  ticks: number,
): NonNullable<BoardSprite["frame"]> {
  const isStill = Object.keys(picture.poses).length === 0;
  const index = isStill ? 0 : getAnimationFrame(getRequiredPose(picture, pose), ticks);
  return { index, count: picture.frames };
}
