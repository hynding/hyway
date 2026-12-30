import type { GridPoint } from "../../core/index.js";
import type { BoardView } from "./BoardView.js";

/** Where on a board, in cells, the mouse or finger of an event is. */
export const getBoardPoint = (
  root: Element,
  view: BoardView,
  event: Pick<MouseEvent, "clientX" | "clientY">,
): GridPoint => {
  const { left, top, width, height } = root.getBoundingClientRect();
  return {
    x: ((event.clientX - left) / width) * view.width - view.margin,
    y: ((event.clientY - top) / height) * view.height - view.margin,
  };
};
