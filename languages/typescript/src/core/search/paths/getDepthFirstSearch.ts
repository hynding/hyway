import { getBestFirstArrivals } from "./getBestFirstArrivals.js";
import { getSearchResult } from "./getSearchResult.js";
import type { SearchGraph } from "./SearchGraph.js";
import type { SearchResult } from "./SearchResult.js";

/**
 * Follows each edge as far as it leads before trying the next. Its path is the first it comes to,
 * often neither short nor cheap. `getDepthFirstSteps` is for nodes that cannot be numbered.
 */
export const getDepthFirstSearch = (graph: SearchGraph): SearchResult =>
  getSearchResult(
    getBestFirstArrivals(graph, ({ depth }) => -depth),
    graph.isGoal,
  );
