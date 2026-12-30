import type { GridPoint, GridSize } from "../../core/index.js";
import type { BoardPicture } from "./BoardPicture.js";
import { getPictureBox } from "./getPictureBox.js";
import { PICTURE_MOTION } from "./PICTURE_MOTION.js";

const PERCENT = 100;
/** The easing under which what falls has gone the square of its share of the time. */
const FALLING = "cubic-bezier(0.333, 0, 0.667, 0.333)";

/** One animation of an element: what `Element.animate` takes. */
type Motion = readonly [keyframes: PropertyIndexedKeyframes, timing: KeyframeAnimationOptions];

const getPercent = (part: number, whole: number): string => `${(PERCENT * part) / whole}%`;

/** What brings an element to where its picture is, or none for one that is there at once. */
const getChangeMotions = ({ sprite, change }: BoardPicture, size: GridSize): Motion[] => {
  const { popMs, popScale, dropMs, dropCells, fadeMs, fadeScale } = PICTURE_MOTION;
  switch (change.kind) {
    case "placed":
      return [];
    case "popped":
      return [[{ scale: [String(popScale), "1"] }, { duration: popMs }]];
    case "dropped": {
      const { height } = getPictureBox(sprite, sprite.at);
      const translate = [`0 ${getPercent(-dropCells, height)}`, "0 0"];
      return [[{ translate }, { duration: dropMs, easing: FALLING }]];
    }
    case "slid": {
      const ends = [change.from, sprite.at].map((at: GridPoint) => getPictureBox(sprite, at));
      const left = ends.map(({ x }) => getPercent(x, size.width));
      const top = ends.map(({ y }) => getPercent(y, size.height));
      return [[{ left, top }, { duration: change.ms }]];
    }
    case "fading":
      return [
        [
          { opacity: ["1", "0"], scale: ["1", String(fadeScale)] },
          { duration: fadeMs, delay: change.after, fill: "forwards" },
        ],
      ];
  }
};

/** To and fro as often as a shake goes, from the middle and back to it. */
const getShake = ({ sprite }: BoardPicture): Motion => {
  const { shakeMs, shakeWaves, shakeCells } = PICTURE_MOTION;
  const far = getPercent(shakeCells, getPictureBox(sprite, sprite.at).width);
  const waves = Array.from({ length: shakeWaves }, () => [far, `-${far}`]).flat();
  return [{ translate: ["0", ...waves, "0"] }, { duration: shakeMs }];
};

const getGlow = (cellPixels: number): Motion => {
  const { glowMs, glowCells, glowColour } = PICTURE_MOTION;
  const getShadow = (blur: number): string => `drop-shadow(0 0 ${blur}px ${glowColour})`;
  return [{ filter: [getShadow(glowCells * cellPixels), getShadow(0)] }, { duration: glowMs }];
};

/**
 * The animations that show how a picture came to be as it is on a board of `size`, shaking and
 * glowing included. `cellPixels` is how wide a cell is on the page.
 */
export const getPictureMotions = (
  picture: BoardPicture,
  size: GridSize,
  cellPixels: number,
): Motion[] => [
  ...getChangeMotions(picture, size),
  ...(picture.isShaking ? [getShake(picture)] : []),
  ...(picture.isGlowing ? [getGlow(cellPixels)] : []),
];
