import type { GridPoint } from "./GridPoint.js";

/** Where a random walk starts and how many steps it takes. */
export interface WalkPlan {
  /** The point the walk starts from. */
  start: GridPoint;
  /** Steps to take, each along one path. */
  stepCount: number;
}
