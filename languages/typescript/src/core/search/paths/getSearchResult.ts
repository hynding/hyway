import type { Arrival } from "./Arrival.js";
import { getFoundPath } from "./getFoundPath.js";
import type { SearchResult } from "./SearchResult.js";

/** What a search that made these arrivals found: a way to the last one when that is a goal. */
export const getSearchResult = (
  arrivals: readonly Arrival[],
  isGoal: (node: number) => boolean,
): SearchResult => {
  const last = arrivals.at(-1);
  return {
    path: last !== undefined && isGoal(last.node) ? getFoundPath(last) : null,
    visited: arrivals.map(({ node }) => node),
  };
};
