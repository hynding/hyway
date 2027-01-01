import type { GridPoint } from "../../data-structures/grids/GridPoint.js";

/** A node of a map: where it is on the map, and what the samples near it are like. */
export interface MapNode {
  readonly place: GridPoint;
  readonly weights: readonly number[];
}
