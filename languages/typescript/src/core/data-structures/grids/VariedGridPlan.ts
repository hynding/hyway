import type { GridSize } from "./GridSize.js";

/** What a random varied grid is made of. */
export interface VariedGridPlan {
  size: GridSize;
  /** The numbers to fill it with: 0 up to this one, which is not among them. */
  kinds: number;
  /** The boxes that may not hold one number in every cell. */
  boxes: GridSize[];
}
