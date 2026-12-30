import type { BoardPicture } from "./BoardPicture.js";
import { PICTURE_MOTION } from "./PICTURE_MOTION.js";
import type { PictureFrame } from "./PictureFrame.js";

/** How far something that takes `ms` milliseconds is, from 0 to 1. */
const getShare = (elapsed: number, ms: number): number =>
  ms <= 0 ? 1 : Math.min(Math.max(elapsed / ms, 0), 1);

const getBetween = (from: number, to: number, share: number): number => from + (to - from) * share;

/** How a picture looks `elapsed` milliseconds after its latest change, shaking and glowing aside. */
const getChangedFrame = ({ sprite, change }: BoardPicture, elapsed: number): PictureFrame => {
  const { at } = sprite;
  const { popMs, popScale, dropMs, dropCells, fadeMs, fadeScale } = PICTURE_MOTION;
  const still = { at, scale: 1, opacity: 1, glow: 0, isMoving: false };
  switch (change.kind) {
    case "placed":
      return still;
    case "popped": {
      const share = getShare(elapsed, popMs);
      return { ...still, scale: getBetween(popScale, 1, share), isMoving: share < 1 };
    }
    case "dropped": {
      const share = getShare(elapsed, dropMs);
      const y = at.y - dropCells * (1 - share ** 2);
      return { ...still, at: { x: at.x, y }, isMoving: share < 1 };
    }
    case "slid": {
      const share = getShare(elapsed, change.ms);
      const x = getBetween(change.from.x, at.x, share);
      const y = getBetween(change.from.y, at.y, share);
      return { ...still, at: { x, y }, isMoving: share < 1 };
    }
    case "fading": {
      const share = getShare(elapsed - change.after, fadeMs);
      const scale = getBetween(1, fadeScale, share);
      return { ...still, scale, opacity: 1 - share, isMoving: share < 1 };
    }
  }
};

/** How a picture looks `elapsed` milliseconds after its latest change. */
export function getPictureFrame(picture: BoardPicture, elapsed: number): PictureFrame {
  const { shakeMs, shakeWaves, shakeCells, glowMs } = PICTURE_MOTION;
  const frame = getChangedFrame(picture, elapsed);
  const shaken = picture.isShaking ? getShare(elapsed, shakeMs) : 1;
  const glown = picture.isGlowing ? getShare(elapsed, glowMs) : 1;
  const shift = shaken < 1 ? Math.sin(shaken * shakeWaves * 2 * Math.PI) * shakeCells : 0;
  return {
    ...frame,
    at: { x: frame.at.x + shift, y: frame.at.y },
    glow: 1 - glown,
    isMoving: frame.isMoving || shaken < 1 || glown < 1,
  };
}
