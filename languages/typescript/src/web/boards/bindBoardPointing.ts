import type { BoardView } from "./BoardView.js";
import { getBoardPoint } from "./getBoardPoint.js";

/**
 * Tells the board on `root` where the player points, in cells: where a mouse or finger comes down,
 * and wherever it goes until it is lifted, off the board too. Other buttons and fingers point at
 * nothing.
 */
export const bindBoardPointing = (root: HTMLElement, getView: () => BoardView): void => {
  let isPointing = false;

  const pointAt = (event: PointerEvent): void => {
    const view = getView();
    view.point?.(getBoardPoint(root, view, event));
  };

  root.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    isPointing = true;
    pointAt(event);
  });
  window.addEventListener("pointermove", (event) => {
    if (isPointing && event.isPrimary) pointAt(event);
  });
  for (const type of ["pointerup", "pointercancel"] as const) {
    window.addEventListener(type, (event) => {
      if (event.isPrimary) isPointing = false;
    });
  }
};
