import type { GridSize } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";

/** The part of an image that shows, the whole of one without frames, and how large in pixels. */
export interface PicturePart extends GridSize {
  readonly image: HTMLImageElement;
  readonly frame: BoardSprite["frame"];
}
