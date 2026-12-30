import type { GridPoint } from "../../core/index.js";
import type { PicturePart } from "./PicturePart.js";

/** Draws the part of an image that shows from its file, its top left corner `at` a pixel. */
export const drawPicturePart = (
  context: CanvasRenderingContext2D,
  { image, frame, width, height }: PicturePart,
  { x, y }: GridPoint,
): void => {
  if (frame === undefined) {
    context.drawImage(image, x, y, width, height);
    return;
  }
  const wide = image.naturalWidth / frame.count;
  const high = image.naturalHeight;
  context.drawImage(image, frame.index * wide, 0, wide, high, x, y, width, height);
};
