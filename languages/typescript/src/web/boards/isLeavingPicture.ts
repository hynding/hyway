import type { BoardPicture } from "./BoardPicture.js";

/** Whether a picture goes from the board by itself once it has moved, and not with a scene. */
export const isLeavingPicture = ({ change, sprite }: BoardPicture): boolean =>
  change.kind === "fading" || sprite.isOnce === true;
