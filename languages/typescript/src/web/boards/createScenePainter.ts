import type { GridSize, Rect } from "../../core/index.js";
import { getCanvasContext } from "../dom-helpers/getCanvasContext.js";
import type { BoardPicture } from "./BoardPicture.js";
import { createPictureFiller } from "./createPictureFiller.js";
import { getPictureBox } from "./getPictureBox.js";
import { PICTURE_MOTION } from "./PICTURE_MOTION.js";
import type { PictureFrame } from "./PictureFrame.js";

/** A cell's pixels while the canvas has no width on the page to go by. */
const DEFAULT_CELL_PIXELS = 32;
const HALF_TURN_DEGREES = 180;

/** A picture to paint and how it looks now. */
type PaintedPicture = readonly [BoardPicture, PictureFrame];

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
  const [width, height] = [Math.round(size.width * cell), Math.round(size.height * cell)];
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
};

/** What the canvas draws a picture with: its box in pixels, and how it looks. */
interface Drawn extends Pick<PictureFrame, "scale" | "opacity" | "glow"> {
  readonly box: Rect;
  readonly turn: number;
  readonly cell: number;
}

/** Draws a picture in its box, about its middle when it is turned, scaled, glowing or see-through. */
const drawPicture = (
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  { box, turn, scale, opacity, glow, cell }: Drawn,
): void => {
  const { x, y, width, height } = box;
  if (turn === 0 && scale === 1 && opacity === 1 && glow === 0) {
    context.drawImage(image, x, y, width, height);
    return;
  }
  const [wide, high] = [width * scale, height * scale];
  context.save();
  context.translate(x + width / 2, y + height / 2);
  if (turn !== 0) context.rotate((turn * Math.PI) / HALF_TURN_DEGREES);
  if (opacity !== 1) context.globalAlpha = opacity;
  if (glow !== 0) {
    context.shadowColor = PICTURE_MOTION.glowColour;
    context.shadowBlur = PICTURE_MOTION.glowCells * cell * glow;
  }
  context.drawImage(image, -wide / 2, -high / 2, wide, high);
  context.restore();
};

const getScaled = ({ x, y, width, height }: Rect, cell: number): Rect => ({
  x: x * cell,
  y: y * cell,
  width: width * cell,
  height: height * cell,
});

/**
 * Paints the pictures of a board of `size` on `canvas`, back to front, in place of what was there.
 * A picture whose image is still loading looks as it did before, and is left out when it is new;
 * `onLoad` runs once an image arrives.
 */
export const createScenePainter = (
  canvas: HTMLCanvasElement,
  onLoad: () => void,
): ((size: GridSize, pictures: readonly PaintedPicture[]) => void) => {
  const context = getCanvasContext(canvas);
  const getImage = createImageLoader(onLoad);
  const getUrl = createPictureFiller(onLoad);
  /** The image each picture was last drawn with, by its number. */
  let drawn = new Map<number, HTMLImageElement>();

  const findImage = ({ number, sprite }: BoardPicture): HTMLImageElement | undefined => {
    const url = getUrl(sprite);
    const image = url === null ? undefined : getImage(url);
    return image?.complete === true ? image : drawn.get(number);
  };

  return (size, pictures) => {
    const cell = getCellPixels(canvas, size);
    fitCanvas(canvas, size, cell);
    context.clearRect(0, 0, canvas.width, canvas.height);
    const images = new Map<number, HTMLImageElement>();
    for (const [picture, { at, ...look }] of pictures) {
      const image = findImage(picture);
      if (image === undefined) continue;
      images.set(picture.number, image);
      const box = getScaled(getPictureBox(picture.sprite, at), cell);
      drawPicture(context, image, { ...look, box, turn: picture.sprite.turn ?? 0, cell });
    }
    drawn = images;
  };
};
