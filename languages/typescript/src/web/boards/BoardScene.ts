import type { GridSize, Vector } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";

/** Everything a board shows at one moment. */
export interface BoardScene {
  /** The board's columns and rows. */
  readonly size: GridSize;
  /** How many cells show around the board on every side; none when left out. */
  readonly margin?: number;
  /** The pictures, back to front. */
  readonly sprites: readonly BoardSprite[];
  /**
   * The milliseconds a picture takes to slide a number of cells. Null, or left out, when nothing
   * moves on the way to this scene: every picture is then where it belongs at once.
   */
  readonly getSlideMs?: ((cells: number) => number) | null;
  /**
   * What the scene shows the outcome of, such as the events of an action. Pictures shake and glow
   * only when it is another than that of the scene before, so that a scene shown again is still.
   * Every scene is another moment when it is left out.
   */
  readonly moment?: unknown;
  /**
   * What the player's pointing at the board does, told where in cells: where a mouse or finger
   * comes down and wherever it is dragged to, which may be off the board. Left out, pointing does
   * nothing and a touch may scroll the page.
   */
  readonly point?: (at: Vector) => void;
}
