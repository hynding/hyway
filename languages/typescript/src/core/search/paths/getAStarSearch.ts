import { getBestFirstArrivals } from "./getBestFirstArrivals.js";
import { getSearchResult } from "./getSearchResult.js";
import type { SearchGraph } from "./SearchGraph.js";
import type { SearchResult } from "./SearchResult.js";

/**
 * Goes on from the node whose cost so far and estimated cost to a goal add up to the least. Its path
 * costs the least when `getEstimate` is never more than the true cost, and never falls along an edge
 * by more than the edge costs; the closer to the truth it is, the fewer nodes the search looks at.
 */
export const getAStarSearch = (
  graph: SearchGraph,
  getEstimate: (node: number) => number,
): SearchResult =>
  getSearchResult(
    getBestFirstArrivals(graph, ({ node, cost }) => cost + getEstimate(node)),
    graph.isGoal,
  );
