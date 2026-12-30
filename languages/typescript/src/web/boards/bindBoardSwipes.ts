import type { Direction, GridPoint } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";
import type { BoardStage } from "./BoardStage.js";
import type { BoardView } from "./BoardView.js";
import { getBoardPoint } from "./getBoardPoint.js";

type Swipe = NonNullable<BoardSprite["swipe"]>;

/** How far a drag goes before it is a swipe and no press, in cells. */
const SWIPE_CELLS = 0.35;

/** Which way a drag goes, along whichever axis it has gone further; null while it is a press. */
const findDirection = (from: GridPoint, to: GridPoint): Direction | null => {
  const [across, down] = [to.x - from.x, to.y - from.y];
  if (Math.max(Math.abs(across), Math.abs(down)) < SWIPE_CELLS) return null;
  if (Math.abs(across) > Math.abs(down)) return across > 0 ? "right" : "left";
  return down > 0 ? "down" : "up";
};

/**
 * Has the pictures of `stage` that hear swipes do so on `root`, which shows them, with a mouse or a
 * finger, as soon as a swipe has gone far enough. The press that ends one does nothing more.
 */
export const bindBoardSwipes = (
  root: HTMLElement,
  stage: BoardStage,
  getView: () => BoardView,
): void => {
  let start: { readonly at: GridPoint; readonly swipe: Swipe } | null = null;
  let isSwiped = false;

  root.addEventListener("pointerdown", (event) => {
    isSwiped = false;
    const at = getBoardPoint(root, getView(), event);
    const swipe = stage.findSwipeAt(at);
    start = swipe === undefined ? null : { at, swipe };
  });
  window.addEventListener("pointermove", (event) => {
    if (start === null) return;
    const direction = findDirection(start.at, getBoardPoint(root, getView(), event));
    if (direction === null) return;
    const { swipe } = start;
    start = null;
    isSwiped = true;
    swipe(direction);
  });
  for (const type of ["pointerup", "pointercancel"]) {
    window.addEventListener(type, () => {
      start = null;
    });
  }
  root.addEventListener(
    "click",
    (event) => {
      if (isSwiped) event.stopImmediatePropagation();
      isSwiped = false;
    },
    { capture: true },
  );
};
