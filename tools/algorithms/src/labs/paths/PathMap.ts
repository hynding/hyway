import type { GridPoint, SearchGraph } from "hyway/core";

/** A map to find a way through. Its cells are numbered row by row. */
export interface PathMap {
  /** What it costs to enter each cell, or null for a wall. */
  readonly costs: readonly (number | null)[];
  readonly graph: SearchGraph;
  /** The steps left from a cell if nothing were in the way. */
  readonly getEstimate: (node: number) => number;
  readonly getPoint: (node: number) => GridPoint;
}
