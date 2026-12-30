import type { GridPoint } from "../../core/index.js";
import { getCanvasContext } from "../dom-helpers/getCanvasContext.js";
import { drawPicturePart } from "./drawPicturePart.js";
import type { PicturePart } from "./PicturePart.js";

/** A copy, or null for a picture that was drawn only once so far. */
type Copy = HTMLCanvasElement | null;

const createCopy = (part: PicturePart, inset: GridPoint): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(inset.x + part.width);
  canvas.height = Math.ceil(inset.y + part.height);
  drawPicturePart(getCanvasContext(canvas), part, inset);
  return canvas;
};

/**
 * Pictures as pixels, to draw again and again: a browser works an SVG file out anew each time it
 * is drawn. A picture is copied the second time it is drawn alike, and its copy is let go of once
 * a whole painting goes without it.
 */
export class PictureCopies {
  private earlier: ReadonlyMap<string, Copy> = new Map();
  private current = new Map<string, Copy>();
  private readonly numbers = new WeakMap<HTMLImageElement, number>();
  private numbered = 0;

  /** Begins another painting, and lets go of the copies that the latest one did not use. */
  startPainting(): void {
    this.earlier = this.current;
    this.current = new Map();
  }

  /** A picture's copy, in which it lies `inset` pixels from the corner; null the first time. */
  take(part: PicturePart, inset: GridPoint): HTMLCanvasElement | null {
    const { image, frame, width, height } = part;
    const place = [frame?.index, inset.x, inset.y, width, height].join(" ");
    const key = `${String(this.getNumber(image))} ${place}`;
    if (!this.current.has(key) && !this.earlier.has(key)) {
      this.current.set(key, null);
      return null;
    }
    const copy = this.current.get(key) ?? this.earlier.get(key) ?? createCopy(part, inset);
    this.current.set(key, copy);
    return copy;
  }

  private getNumber(image: HTMLImageElement): number {
    const number = this.numbers.get(image) ?? this.numbered++;
    this.numbers.set(image, number);
    return number;
  }
}
