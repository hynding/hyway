import type { GridSize } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";

/** Everything a board shows at one moment. */
export interface BoardScene {
  /** The board's columns and rows. */
  readonly size: GridSize;
  /** The pictures, back to front. */
  readonly sprites: readonly BoardSprite[];
}
