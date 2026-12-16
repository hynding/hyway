import { getRequiredItem } from "../data-structures/arrays/getRequiredItem.js";
import type { Animation } from "./Animation.js";

/** Sprite sheet frame to show `ticks` ticks into an animation. Throws a RangeError for an animation with no frames or a tick rate below 1. */
export const getAnimationFrame = (animation: Animation, ticks: number): number => {
  const { frames, ticksPerFrame, loop: isLooping } = animation;
  if (frames.length === 0) {
    throw new RangeError("animation needs at least one frame");
  }
  if (ticksPerFrame < 1) {
    throw new RangeError("ticks per frame must be at least 1");
  }
  const step = Math.floor(Math.max(0, ticks) / ticksPerFrame);
  return getRequiredItem(
    frames,
    isLooping ? step % frames.length : Math.min(step, frames.length - 1),
  );
};
