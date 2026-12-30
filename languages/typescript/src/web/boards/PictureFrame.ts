import type { GridPoint } from "../../core/index.js";

/** How a picture looks at one moment: `at` may lie between cells, and `scale` 1 is its full size. */
export interface PictureFrame {
  readonly at: GridPoint;
  readonly scale: number;
  readonly opacity: number;
  /** How strongly it glows, from 0 to 1. */
  readonly glow: number;
  /** Degrees clockwise it is turned by, beside its own turn. */
  readonly turn: number;
  /** How far it has lost its colours, and how strongly it flares as it goes, both from 0 to 1. */
  readonly grey: number;
  readonly flare: number;
  /** Whether the picture looks different a moment later. */
  readonly isMoving: boolean;
}
