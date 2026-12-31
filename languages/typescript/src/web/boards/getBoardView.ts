import type { GridSize } from "../../core/index.js";
import type { BoardScene } from "./BoardScene.js";
import type { BoardView } from "./BoardView.js";

/** The most cells a board has along its shorter side that are squares to look at, not a measure. */
const MOST_SQUARES = 20;

/**
 * How many cells the lengths of motions count as one, so that a picture rises, shakes and glows
 * about as far on a board of a thousand fine cells as on one of twenty.
 */
const getReach = ({ width, height }: GridSize): number =>
  Math.max(1, Math.min(width, height) / MOST_SQUARES);

/** How many cells a scene shows, those around its board included, and what pointing there does. */
export const getBoardView = ({ size, margin = 0, point }: BoardScene): BoardView => ({
  width: size.width + 2 * margin,
  height: size.height + 2 * margin,
  margin,
  reach: getReach(size),
  ...(point && { point }),
});
