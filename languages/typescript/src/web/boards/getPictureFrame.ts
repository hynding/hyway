import type { BoardPicture } from "./BoardPicture.js";
import { getMotionLook } from "./getMotionLook.js";
import { getMotionMs } from "./getMotionMs.js";
import { PICTURE_MOTION } from "./PICTURE_MOTION.js";
import type { PictureFrame } from "./PictureFrame.js";

/** Where a picture is, how large and how opaque, by the way it came to be as it is. */
type ChangedFrame = Pick<PictureFrame, "at" | "scale" | "opacity" | "isMoving">;

/**
 * The milliseconds since a picture's latest change and those since the page was opened, and how
 * many cells the lengths of motions count as one.
 */
interface PictureTime {
  readonly elapsed: number;
  readonly now: number;
  readonly reach: number;
}

/** How far something that takes `ms` milliseconds is, from 0 to 1. */
const getShare = (elapsed: number, ms: number): number =>
  ms <= 0 ? 1 : Math.min(Math.max(elapsed / ms, 0), 1);

const getBetween = (from: number, to: number, share: number): number => from + (to - from) * share;

/** How a picture looks `elapsed` milliseconds after its latest change, and nothing else about it. */
const getChangedFrame = (
  { sprite, change }: BoardPicture,
  { elapsed, reach }: PictureTime,
): ChangedFrame => {
  const { at } = sprite;
  const { popMs, popScale, dropMs, dropCells, fadeMs, fadeScale } = PICTURE_MOTION;
  const still = { at, scale: 1, opacity: 1, isMoving: false };
  switch (change.kind) {
    case "placed":
      return still;
    case "popped": {
      const share = getShare(elapsed, popMs);
      return { ...still, scale: getBetween(popScale, 1, share), isMoving: share < 1 };
    }
    case "dropped": {
      const share = getShare(elapsed, dropMs);
      const y = at.y - dropCells * reach * (1 - share ** 2);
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

/** What a picture's own motion adds to how it looks; nothing for one that has none. */
const getMoved = (
  { sprite, motion }: BoardPicture,
  frame: ChangedFrame,
  { elapsed, now, reach }: PictureTime,
): Omit<PictureFrame, "glow"> => {
  const { opacity = 1 } = sprite;
  if (motion === null) {
    return { ...frame, opacity: frame.opacity * opacity, turn: 0, grey: 0, flare: 0 };
  }
  const isEndless = motion.kind === "breathing";
  const place = { at: sprite.at, reach };
  const { shift, ...look } = getMotionLook(motion, place, isEndless ? now : elapsed);
  const end = (motion.after ?? 0) + getMotionMs(motion, sprite.at);
  return {
    ...look,
    at: { x: frame.at.x + shift.x, y: frame.at.y + shift.y },
    scale: frame.scale * look.scale,
    opacity: frame.opacity * opacity * look.opacity,
    isMoving: frame.isMoving || elapsed < end,
  };
};

/**
 * How a picture looks at a time. One that breathes goes by the time of the page, so that its breath
 * does not start again with a scene.
 */
export function getPictureFrame(picture: BoardPicture, time: PictureTime): PictureFrame {
  const { elapsed, reach } = time;
  const { shakeMs, shakeWaves, shakeCells, glowMs } = PICTURE_MOTION;
  const frame = getMoved(picture, getChangedFrame(picture, time), time);
  const shaken = picture.isShaking ? getShare(elapsed, shakeMs) : 1;
  const glown = picture.isGlowing ? getShare(elapsed, glowMs) : 1;
  const far = shakeCells * reach;
  const shift = shaken < 1 ? Math.sin(shaken * shakeWaves * 2 * Math.PI) * far : 0;
  return {
    ...frame,
    at: { x: frame.at.x + shift, y: frame.at.y },
    glow: 1 - glown,
    isMoving: frame.isMoving || shaken < 1 || glown < 1,
  };
}
