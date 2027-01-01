import type { PlanningAction } from "hyway/core";

/** A block put from one place to another; a place is a block, or the table. */
export interface BlockMove extends PlanningAction<string> {
  readonly block: string;
  readonly to: string;
}
