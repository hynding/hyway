import type { HywaySiftStage } from "./HywaySiftStage.js";

/**
 * Lists of which each is made from the one before it and read nowhere else, so that one loop makes
 * the last of them, or answers what is asked about it. `name` is what the last list goes by, and
 * `isGiven` whether it is handed back rather than named.
 */
export interface HywaySift {
  readonly stages: readonly HywaySiftStage[];
  readonly name: string;
  readonly isGiven: boolean;
}
