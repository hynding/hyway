import type { GridSize } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";
import { getPictureBox } from "./getPictureBox.js";
import { getScrolledStart } from "./getScrolledStart.js";

type StyleName =
  | "left"
  | "top"
  | "width"
  | "height"
  | "transform"
  | "willChange"
  | "backgroundSize"
  | "backgroundPosition";

const PERCENT = 100;

const getPercent = (part: number, whole: number): string => `${(PERCENT * part) / whole}%`;

/** How the part of a picture that shows fills its box, for one that does not show whole. */
const getFrameStyles = ({
  frame,
}: BoardSprite): Pick<Record<StyleName, string>, "backgroundSize" | "backgroundPosition"> => {
  if (frame === undefined) return { backgroundSize: "", backgroundPosition: "" };
  const { index, count } = frame;
  // A background's place is the share of what does not fit that lies to its left.
  const place = count === 1 ? "0%" : getPercent(index, count - 1);
  return { backgroundSize: `${getPercent(count, 1)} 100%`, backgroundPosition: `${place} 0px` };
};

/**
 * The styles that put a sprite's element where it belongs on a board of `size`. A picture that is
 * repeated is one strip, a copy wider than the board. Only its `transform` changes as it moves, so
 * a browser moves what it has painted already.
 */
export function getPictureStyles(
  sprite: BoardSprite,
  size: GridSize,
): Readonly<Record<StyleName, string>> {
  const { turn, scrolledBy } = sprite;
  const box = getPictureBox(sprite, sprite.at);
  const down = {
    top: getPercent(box.y, size.height),
    height: getPercent(box.height, size.height),
  };
  if (scrolledBy === undefined) {
    return {
      ...down,
      left: getPercent(box.x, size.width),
      width: getPercent(box.width, size.width),
      transform: turn === undefined ? "" : `rotate(${turn}deg)`,
      willChange: "",
      ...getFrameStyles(sprite),
    };
  }
  const strip = size.width + box.width;
  return {
    ...down,
    left: "0%",
    width: getPercent(strip, size.width),
    transform: `translateX(${getPercent(getScrolledStart(box, scrolledBy), strip)})`,
    willChange: "transform",
    backgroundSize: `${getPercent(box.width, strip)} 100%`,
    backgroundPosition: "0% 0px",
  };
}
