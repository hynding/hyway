import type { Animation } from "../../core/index.js";
import type { PosedPicture } from "./PosedPicture.js";

/** A pose of a picture. Throws a RangeError when the picture has none called so. */
export function getRequiredPose({ url, poses }: PosedPicture, pose: string): Animation {
  const found = poses[pose];
  if (found === undefined) throw new RangeError(`the picture ${url} has no pose "${pose}"`);
  return found;
}
