import type { FoundPath } from "./FoundPath.js";

/** What a search of a graph found, and how it went about it. */
export interface SearchResult {
  /** The way to a goal, or null when the search found none. */
  readonly path: FoundPath | null;
  /** The nodes the search looked at, in order, the goal last when it found one. */
  readonly visited: readonly number[];
}
