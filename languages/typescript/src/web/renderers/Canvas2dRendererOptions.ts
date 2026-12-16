import type { Circle, Polygon } from "../../core/index.js";

/** Which canvas a `Canvas2dRenderer` draws on, what it draws and whether it animates. */
export interface Canvas2dRendererOptions {
  /** The canvas to find when there is no `element`. */
  selector?: string;
  element?: HTMLCanvasElement | null;
  /** Sizes the canvas to the window, now and on every resize. */
  stretchToFit?: boolean;
  graphics?: (Circle | Polygon)[];
  /** Keeps drawing on every animation frame instead of drawing once. */
  animate?: boolean;
  /** Runs before each draw with the frame's timestamp. */
  step?: (deltaTime?: number) => void;
}
