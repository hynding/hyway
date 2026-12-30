import { getRequiredPose } from "./getRequiredPose.js";
import type { PosedPicture } from "./PosedPicture.js";

/** The ticks a pose of a picture plays for once. Throws a RangeError for a pose it does not have. */
export function getPoseTicks(picture: PosedPicture, pose: string): number {
  const { frames, ticksPerFrame } = getRequiredPose(picture, pose);
  return frames.length * ticksPerFrame;
}
