import type { GridSize } from "../../core/index.js";
import { getCanvasContext } from "../dom-helpers/getCanvasContext.js";
import type { PictureFrame } from "./PictureFrame.js";

/** A cell's pixels while the canvas has no width on the page to go by. */
const DEFAULT_CELL_PIXELS = 32;
const HALF_TURN_DEGREES = 180;

/** A picture to paint: where it is loaded from, how it looks now and the degrees it is turned by. */
type PaintedPicture = PictureFrame & { readonly url: string; readonly turn: number };

/** Loads each image once; `onLoad` runs whenever one arrives. */
const createImageLoader = (onLoad: () => void): ((url: string) => HTMLImageElement) => {
  const images = new Map<string, HTMLImageElement>();
  return (url) => {
    const known = images.get(url);
    if (known !== undefined) return known;
    const image = document.createElement("img");
    image.addEventListener("load", onLoad);
    image.src = url;
    images.set(url, image);
    return image;
  };
};

/** Whole pixels per cell, so that a cell is as sharp as the screen shows it. */
const getCellPixels = (canvas: HTMLCanvasElement, { width }: GridSize): number =>
  canvas.clientWidth === 0
    ? DEFAULT_CELL_PIXELS
    : Math.ceil((canvas.clientWidth * window.devicePixelRatio) / width);

/** Sizes the canvas for a scene; setting a size erases it, so an unchanged one is left alone. */
const fitCanvas = (canvas: HTMLCanvasElement, size: GridSize, cell: number): void => {
  const [width, height] = [size.width * cell, size.height * cell];
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
};

/** Draws a picture on its cell, about the cell's middle when it is turned, scaled or see-through. */
const drawPicture = (
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  { at, turn, scale, opacity, cell }: PaintedPicture & { readonly cell: number },
): void => {
  if (turn === 0 && scale === 1 && opacity === 1) {
    context.drawImage(image, at.x * cell, at.y * cell, cell, cell);
    return;
  }
  const side = cell * scale;
  context.save();
  context.translate((at.x + 1 / 2) * cell, (at.y + 1 / 2) * cell);
  if (turn !== 0) context.rotate((turn * Math.PI) / HALF_TURN_DEGREES);
  if (opacity !== 1) context.globalAlpha = opacity;
  context.drawImage(image, -side / 2, -side / 2, side, side);
  context.restore();
};

/**
 * Paints the pictures of a board of `size` on `canvas`, back to front, in place of what was there.
 * A picture that is still loading is left out; `onLoad` runs once it arrives.
 */
export const createScenePainter = (
  canvas: HTMLCanvasElement,
  onLoad: () => void,
): ((size: GridSize, pictures: readonly PaintedPicture[]) => void) => {
  const context = getCanvasContext(canvas);
  const getImage = createImageLoader(onLoad);
  return (size, pictures) => {
    const cell = getCellPixels(canvas, size);
    fitCanvas(canvas, size, cell);
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const picture of pictures) {
      const image = getImage(picture.url);
      if (image.complete) drawPicture(context, image, { ...picture, cell });
    }
  };
};
