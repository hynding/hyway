import type { GridPoint } from "../../core/index.js";

/** How a picture looks at one moment: `at` may lie between cells, and `scale` 1 is its full size. */
export interface PictureFrame {
  readonly at: GridPoint;
  readonly scale: number;
  readonly opacity: number;
  /** How strongly it glows, from 0 to 1. */
  readonly glow: number;
  /** Whether the picture looks different a moment later. */
  readonly isMoving: boolean;
}
