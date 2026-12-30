import type { GridSize, Rect } from "../../core/index.js";
import { getCanvasContext } from "../dom-helpers/getCanvasContext.js";
import type { BoardPicture } from "./BoardPicture.js";
import type { BoardSprite } from "./BoardSprite.js";
import { createPictureFiller } from "./createPictureFiller.js";
import { getPictureBox } from "./getPictureBox.js";
import { getScrolledStart } from "./getScrolledStart.js";
import { PICTURE_MOTION } from "./PICTURE_MOTION.js";
import type { PictureFrame } from "./PictureFrame.js";

/** A cell's pixels while the canvas has no width on the page to go by. */
const DEFAULT_CELL_PIXELS = 32;
/** The most pixels a canvas is wide while it has no width on the page. */
const MAX_DEFAULT_WIDTH = 2048;
/** Below as many pixels a cell need not be a whole number of them. */
const SMALL_CELL_PIXELS = 4;
const HALF_TURN_DEGREES = 180;
/** How much wider each copy of a repeated picture is drawn, which hides the seam to the next. */
const COPY_OVERLAP_PIXELS = 1;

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

/**
 * Pixels per cell, whole ones so that a cell is as sharp as the screen shows it. Cells of a few
 * pixels are a measure rather than squares to look at, and the canvas is then as wide as it shows.
 */
const getCellPixels = (canvas: HTMLCanvasElement, { width }: GridSize): number => {
  if (canvas.clientWidth === 0) return Math.min(DEFAULT_CELL_PIXELS, MAX_DEFAULT_WIDTH / width);
  const pixels = (canvas.clientWidth * window.devicePixelRatio) / width;
  return pixels < SMALL_CELL_PIXELS ? pixels : Math.ceil(pixels);
};

/** Sizes the canvas for a scene; setting a size erases it, so an unchanged one is left alone. */
const fitCanvas = (canvas: HTMLCanvasElement, size: GridSize, cell: number): void => {
  const [width, height] = [Math.round(size.width * cell), Math.round(size.height * cell)];
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
};

/** What the canvas draws a picture with: its box in pixels, the part of it to draw, and how it looks. */
interface Drawn extends Pick<PictureFrame, "scale" | "opacity" | "glow"> {
  readonly image: HTMLImageElement;
  readonly box: Rect;
  readonly frame: BoardSprite["frame"];
  readonly turn: number;
  readonly cell: number;
}

/** Draws the part of an image that shows, the whole of one without frames, so that it fills `box`. */
const drawPart = (
  context: CanvasRenderingContext2D,
  { image, frame }: Pick<Drawn, "image" | "frame">,
  { x, y, width, height }: Rect,
): void => {
  if (frame === undefined) {
    context.drawImage(image, x, y, width, height);
    return;
  }
  const wide = image.naturalWidth / frame.count;
  const high = image.naturalHeight;
  context.drawImage(image, frame.index * wide, 0, wide, high, x, y, width, height);
};

/** Draws a picture in its box, about its middle when it is turned, scaled, glowing or see-through. */
const drawPicture = (context: CanvasRenderingContext2D, drawn: Drawn): void => {
  const { box, turn, scale, opacity, glow, cell } = drawn;
  const { x, y, width, height } = box;
  if (turn === 0 && scale === 1 && opacity === 1 && glow === 0) {
    drawPart(context, drawn, box);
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
  drawPart(context, drawn, { x: -wide / 2, y: -high / 2, width: wide, height: high });
  context.restore();
};

/** The boxes of copies side by side, the first of them `box`, that reach as far as `end`. */
const getCopyBoxes = (box: Rect, end: number): Rect[] =>
  Array.from({ length: Math.ceil((end - box.x) / box.width) }, (_, place) => ({
    ...box,
    x: box.x + place * box.width,
    width: box.width + COPY_OVERLAP_PIXELS,
  }));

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
      const { turn = 0, frame, scrolledBy } = picture.sprite;
      const box = getPictureBox(picture.sprite, at);
      if (scrolledBy === undefined) {
        drawPicture(context, { ...look, image, box: getScaled(box, cell), frame, turn, cell });
        continue;
      }
      const first = getScaled({ ...box, x: getScrolledStart(box, scrolledBy) }, cell);
      for (const { x, y, width, height } of getCopyBoxes(first, canvas.width)) {
        context.drawImage(image, x, y, width, height);
      }
    }
    drawn = images;
  };
};
