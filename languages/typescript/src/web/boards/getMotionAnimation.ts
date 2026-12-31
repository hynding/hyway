import type { BoardSprite } from "./BoardSprite.js";
import { getMotionLook } from "./getMotionLook.js";
import { getMotionMs } from "./getMotionMs.js";
import { getPictureBox } from "./getPictureBox.js";
import type { MotionLook } from "./MotionLook.js";
import { SPRITE_MOTION } from "./SPRITE_MOTION.js";
import type { SpriteMotion } from "./SpriteMotion.js";

const PERCENT = 100;
/** How far apart the keyframes of a motion are, about as far as the frames of a screen. */
const KEYFRAME_MS = 16;
/** Enough decimals for a part of a pixel. */
const DECIMALS = 3;

/** An animation as `Element.animate` takes it. */
type MotionAnimation = readonly [
  keyframes: Record<string, string[]>,
  timing: KeyframeAnimationOptions,
];

const getText = (value: number): string => String(Number(value.toFixed(DECIMALS)));

/** How many cells the lengths of a motion count as one, and how many pixels on the page that is. */
interface MotionMeasure {
  readonly reach: number;
  readonly reachPixels: number;
}

/** The styles of a picture that looks as a motion has it. */
const getLookStyles = (
  sprite: BoardSprite,
  { shift, scale, turn, opacity, grey, flare }: MotionLook,
  { reachPixels }: MotionMeasure,
): Record<string, string> => {
  const { width, height } = getPictureBox(sprite, sprite.at);
  const { flareCells, flareColour, greyDimming } = SPRITE_MOTION;
  const across = getText((PERCENT * shift.x) / width);
  const down = getText((PERCENT * shift.y) / height);
  const blur = getText(flareCells * flare * reachPixels);
  const dimmed = getText(1 - greyDimming * grey);
  return {
    translate: `${across}% ${down}%`,
    scale: getText(scale),
    rotate: `${getText(turn)}deg`,
    opacity: getText((sprite.opacity ?? 1) * opacity),
    filter: `grayscale(${getText(grey)}) brightness(${dimmed}) drop-shadow(0 0 ${blur}px ${flareColour})`,
  };
};

/**
 * The animation that shows what a picture does by itself: its look at every few milliseconds, of
 * which the browser needs only the styles that change. It stays as it ends.
 */
export const getMotionAnimation = (
  sprite: BoardSprite,
  motion: SpriteMotion,
  measure: MotionMeasure,
): MotionAnimation => {
  const { at } = sprite;
  const place = { at, reach: measure.reach };
  const { after = 0 } = motion;
  const isEndless = motion.kind === "breathing";
  const ms = isEndless ? SPRITE_MOTION.breathingMs : getMotionMs(motion, at);
  const count = Math.ceil(ms / KEYFRAME_MS);
  const looks = Array.from({ length: count + 1 }, (_, step) =>
    getLookStyles(sprite, getMotionLook(motion, place, after + (ms * step) / count), measure),
  );
  const names = Object.keys(looks[0] ?? {});
  const keyframes = names
    .map((name): [string, string[]] => [name, looks.map((look) => look[name] ?? "")])
    .filter(([, values]) => new Set(values).size > 1);
  const timing: KeyframeAnimationOptions = isEndless
    ? { duration: ms, iterations: Infinity }
    : { duration: ms, delay: after, fill: "both" };
  return [Object.fromEntries(keyframes), timing];
};
