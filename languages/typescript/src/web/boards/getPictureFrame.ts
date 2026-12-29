import type { BoardPicture } from "./BoardPicture.js";
import { PICTURE_MOTION } from "./PICTURE_MOTION.js";
import type { PictureFrame } from "./PictureFrame.js";

/** How far something that takes `ms` milliseconds is, from 0 to 1. */
const getShare = (elapsed: number, ms: number): number =>
  ms <= 0 ? 1 : Math.min(Math.max(elapsed / ms, 0), 1);

const getBetween = (from: number, to: number, share: number): number => from + (to - from) * share;

/** How a picture looks `elapsed` milliseconds after its latest change. */
export function getPictureFrame({ sprite, change }: BoardPicture, elapsed: number): PictureFrame {
  const { at } = sprite;
  const { popMs, popScale, fadeMs, fadeScale } = PICTURE_MOTION;
  switch (change.kind) {
    case "placed":
      return { at, scale: 1, opacity: 1, isMoving: false };
    case "popped": {
      const share = getShare(elapsed, popMs);
      return { at, scale: getBetween(popScale, 1, share), opacity: 1, isMoving: share < 1 };
    }
    case "slid": {
      const share = getShare(elapsed, change.ms);
      const x = getBetween(change.from.x, at.x, share);
      const y = getBetween(change.from.y, at.y, share);
      return { at: { x, y }, scale: 1, opacity: 1, isMoving: share < 1 };
    }
    case "fading": {
      const share = getShare(elapsed - change.after, fadeMs);
      const scale = getBetween(1, fadeScale, share);
      return { at, scale, opacity: 1 - share, isMoving: share < 1 };
    }
  }
}
