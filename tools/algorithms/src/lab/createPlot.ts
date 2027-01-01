import type { Vector } from "hyway/core";

/** Where a plot is in a scene, and the numbers at its edges. */
interface PlotFrame {
  readonly size: { readonly width: number; readonly height: number };
  /** The lowest and highest number from left to right. */
  readonly across: readonly [low: number, high: number];
  /** The lowest and highest number from bottom to top. */
  readonly up: readonly [low: number, high: number];
}

/** What goes between the numbers of samples and the places of a scene. */
export interface Plot {
  readonly getPlace: (sample: readonly number[]) => Vector;
  readonly getSample: (place: Vector) => [number, number];
}

/** A plot that fills a scene, higher numbers further up. */
export const createPlot = ({ size, across, up }: PlotFrame): Plot => {
  const [left, right] = across;
  const [bottom, top] = up;
  return {
    getPlace: ([x = 0, y = 0]) => ({
      x: ((x - left) / (right - left)) * size.width,
      y: ((top - y) / (top - bottom)) * size.height,
    }),
    getSample: ({ x, y }) => [
      left + (x / size.width) * (right - left),
      top - (y / size.height) * (top - bottom),
    ],
  };
};
