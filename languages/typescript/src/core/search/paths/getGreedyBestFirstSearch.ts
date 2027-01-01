import { getBestFirstArrivals } from "./getBestFirstArrivals.js";
import { getSearchResult } from "./getSearchResult.js";
import type { SearchGraph } from "./SearchGraph.js";
import type { SearchResult } from "./SearchResult.js";

/**
 * Goes on from the node that `getEstimate` puts closest to a goal, whatever it cost to get there:
 * often quick, and its path may cost more than it has to.
 */
export const getGreedyBestFirstSearch = (
  graph: SearchGraph,
  getEstimate: (node: number) => number,
): SearchResult =>
  getSearchResult(
    getBestFirstArrivals(graph, ({ node }) => getEstimate(node)),
    graph.isGoal,
  );
