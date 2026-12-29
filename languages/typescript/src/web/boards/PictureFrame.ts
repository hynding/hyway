import type { GridPoint } from "../../core/index.js";

/** How a picture looks at one moment: `at` may lie between cells, and `scale` 1 fills a cell. */
export interface PictureFrame {
  readonly at: GridPoint;
  readonly scale: number;
  readonly opacity: number;
  /** Whether the picture looks different a moment later. */
  readonly isMoving: boolean;
}
