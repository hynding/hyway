import type { DecisionProcess } from "hyway/core";

/** A grid to walk about in: an action is a direction, by its place in `DIRECTIONS`. */
export interface GridWorld {
  /** What is in each cell: `S` the start, `G` the goal, `x` a pit, `#` a wall, `.` nothing. */
  readonly cells: readonly string[];
  readonly process: DecisionProcess;
}
