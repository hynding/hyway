import type { NON_SPECIFIC_TAG } from "./constants/index.js";

/** A node's tag and anchor, read before its content. */
export interface Properties {
  tag: string | typeof NON_SPECIFIC_TAG | null;
  tagPosition: number;
  anchor: string | null;
}
