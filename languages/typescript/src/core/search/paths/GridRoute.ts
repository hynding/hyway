import type { GridPoint } from "../../data-structures/grids/GridPoint.js";
import type { GridSize } from "../../data-structures/grids/GridSize.js";

/** From where to where on a grid. */
export interface GridRoute {
  readonly size: GridSize;
  readonly start: GridPoint;
  readonly goal: GridPoint;
}
