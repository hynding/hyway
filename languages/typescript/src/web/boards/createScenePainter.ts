import type { GridSize, Rect } from "../../core/index.js";
import { getCanvasContext } from "../dom-helpers/getCanvasContext.js";
import type { BoardPicture } from "./BoardPicture.js";
import type { BoardView } from "./BoardView.js";
import { createPictureFiller } from "./createPictureFiller.js";
import { getScrolledStart } from "./getScrolledStart.js";
import { getViewBox } from "./getViewBox.js";
import type { PictureFrame } from "./PictureFrame.js";
import { PicturePainter } from "./PicturePainter.js";

/** A cell's pixels while the canvas has no width on the page to go by. */
const DEFAULT_CELL_PIXELS = 32;
/** The most pixels a canvas is wide while it has no width on the page. */
const MAX_DEFAULT_WIDTH = 2048;
/** Below as many pixels a cell need not be a whole number of them. */
const SMALL_CELL_PIXELS = 4;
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
 * Paints the pictures in the `view` of a board on `canvas`, back to front, in place of what was there.
 * A picture whose image is still loading looks as it did before, and is left out when it is new;
 * `onLoad` runs once an image arrives.
 */
export const createScenePainter = (
  canvas: HTMLCanvasElement,
  onLoad: () => void,
): ((view: BoardView, pictures: readonly PaintedPicture[]) => void) => {
  const context = getCanvasContext(canvas);
  const painter = new PicturePainter(canvas);
  const getImage = createImageLoader(onLoad);
  const getUrl = createPictureFiller(onLoad);
  /** The image each picture was last drawn with, by its number. */
  let drawn = new Map<number, HTMLImageElement>();

  const findImage = ({ number, sprite }: BoardPicture): HTMLImageElement | undefined => {
    const url = getUrl(sprite);
    const image = url === null ? undefined : getImage(url);
    return image?.complete === true ? image : drawn.get(number);
  };

  return (view, pictures) => {
    const cell = getCellPixels(canvas, view);
    const reachPixels = cell * view.reach;
    fitCanvas(canvas, view, cell);
    painter.startPainting();
    const images = new Map<number, HTMLImageElement>();
    for (const [picture, { at, ...look }] of pictures) {
      const image = findImage(picture);
      if (image === undefined) continue;
      images.set(picture.number, image);
      const { frame, scrolledBy } = picture.sprite;
      const box = getViewBox(picture.sprite, at, view);
      if (scrolledBy === undefined) {
        const turn = (picture.sprite.turn ?? 0) + look.turn;
        const { x, y, width, height } = getScaled(box, cell);
        painter.paint({ ...look, at: { x, y }, image, frame, width, height, turn, reachPixels });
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
