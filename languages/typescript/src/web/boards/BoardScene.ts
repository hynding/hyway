import type { GridSize } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";

/** Everything a board shows at one moment. */
export interface BoardScene {
  /** The board's columns and rows. */
  readonly size: GridSize;
  /** The pictures, back to front. */
  readonly sprites: readonly BoardSprite[];
  /**
   * The milliseconds a picture takes to slide a number of cells. Null, or left out, when nothing
   * moves on the way to this scene: every picture is then where it belongs at once.
   */
  readonly getSlideMs?: ((cells: number) => number) | null;
}
