import type { BoardSprite } from "./BoardSprite.js";
import type { BoardView } from "./BoardView.js";
import { getScrolledStart } from "./getScrolledStart.js";
import { getViewBox } from "./getViewBox.js";

type StyleName =
  | "left"
  | "top"
  | "width"
  | "height"
  | "opacity"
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
 * The styles that put a sprite's element where it belongs in the `view` of a board. A picture that is
 * repeated is one strip, a copy wider than the board. Only its `transform` changes as it moves, so
 * a browser moves what it has painted already.
 */
export function getPictureStyles(
  sprite: BoardSprite,
  view: BoardView,
): Readonly<Record<StyleName, string>> {
  const { turn, scrolledBy, opacity } = sprite;
  const box = getViewBox(sprite, sprite.at, view);
  const alike = {
    top: getPercent(box.y, view.height),
    height: getPercent(box.height, view.height),
    opacity: opacity === undefined ? "" : String(opacity),
  };
  if (scrolledBy === undefined) {
    return {
      ...alike,
      left: getPercent(box.x, view.width),
      width: getPercent(box.width, view.width),
      transform: turn === undefined ? "" : `rotate(${turn}deg)`,
      willChange: "",
      ...getFrameStyles(sprite),
    };
  }
  const strip = view.width + box.width;
  return {
    ...alike,
    left: "0%",
    width: getPercent(strip, view.width),
    transform: `translateX(${getPercent(getScrolledStart(box, scrolledBy), strip)})`,
    willChange: "transform",
    backgroundSize: `${getPercent(box.width, strip)} 100%`,
    backgroundPosition: "0% 0px",
  };
}
