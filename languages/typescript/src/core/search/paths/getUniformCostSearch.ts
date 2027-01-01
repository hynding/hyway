import { getBestFirstArrivals } from "./getBestFirstArrivals.js";
import { getSearchResult } from "./getSearchResult.js";
import type { SearchGraph } from "./SearchGraph.js";
import type { SearchResult } from "./SearchResult.js";

/** Looks at the nodes from the cheapest to reach to the dearest, so its path costs the least. */
export const getUniformCostSearch = (graph: SearchGraph): SearchResult =>
  getSearchResult(
    getBestFirstArrivals(graph, ({ cost }) => cost),
    graph.isGoal,
  );
