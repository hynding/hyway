import type { GridSize } from "hyway/core";

/** A board on which a line of one's own pieces wins. */
export interface GameBoard extends GridSize {
  /** How many pieces in a row win. */
  readonly lineLength: number;
  /** Whether pieces drop to the lowest open cell of their column, or stay where they are put. */
  readonly falls: "drop" | "stay";
}
