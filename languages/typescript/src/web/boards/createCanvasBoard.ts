import type { GridSize } from "../../core/index.js";
import { getCanvasContext } from "../dom-helpers/getCanvasContext.js";
import type { Board } from "./Board.js";
import type { BoardScene } from "./BoardScene.js";
import type { BoardSprite } from "./BoardSprite.js";

/** A cell's pixels while the canvas has no width on the page to go by. */
const DEFAULT_CELL_PIXELS = 32;
const HALF_TURN_DEGREES = 180;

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

const drawTurned = (
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  { at, turn = 0, cell }: BoardSprite & { cell: number },
): void => {
  context.save();
  context.translate((at.x + 1 / 2) * cell, (at.y + 1 / 2) * cell);
  context.rotate((turn * Math.PI) / HALF_TURN_DEGREES);
  context.drawImage(image, -cell / 2, -cell / 2, cell, cell);
  context.restore();
};

/**
 * A board drawn on `canvas`. A picture that is still loading is left out, and the scene is drawn
 * again once it arrives.
 */
export const createCanvasBoard = (canvas: HTMLCanvasElement): Board => {
  const context = getCanvasContext(canvas);
  let shown: BoardScene | null = null;

  const paint = (): void => {
    if (shown === null) return;
    const { size, sprites } = shown;
    const cell = getCellPixels(canvas, size);
    fitCanvas(canvas, size, cell);
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const sprite of sprites) {
      const image = getImage(sprite.url);
      if (!image.complete) continue;
      if (sprite.turn === undefined) {
        context.drawImage(image, sprite.at.x * cell, sprite.at.y * cell, cell, cell);
      } else {
        drawTurned(context, image, { ...sprite, cell });
      }
    }
  };
  const getImage = createImageLoader(paint);

  return {
    draw(scene) {
      shown = scene;
      paint();
    },
  };
};
