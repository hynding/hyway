import { getBestFirstArrivals } from "./getBestFirstArrivals.js";
import { getSearchResult } from "./getSearchResult.js";
import type { SearchGraph } from "./SearchGraph.js";
import type { SearchResult } from "./SearchResult.js";

/**
 * Looks at every node as many edges from the start before any that is further, so its path has the
 * fewest edges, whatever they cost. `getShortestSteps` is quicker where every node has the same steps.
 */
export const getBreadthFirstSearch = (graph: SearchGraph): SearchResult =>
  getSearchResult(
    getBestFirstArrivals(graph, ({ depth }) => depth),
    graph.isGoal,
  );
