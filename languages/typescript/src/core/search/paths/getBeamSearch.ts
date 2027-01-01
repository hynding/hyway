import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getSortedItems } from "../../data-structures/arrays/getSortedItems.js";
import { requireNode } from "../../data-structures/graphs/requireNode.js";
import type { Arrival } from "./Arrival.js";
import { getCheckedEdges } from "./getCheckedEdges.js";
import { getSearchResult } from "./getSearchResult.js";
import type { SearchGraph } from "./SearchGraph.js";
import type { SearchResult } from "./SearchResult.js";

/** The arrivals one edge further than `places`, at nodes not seen before. */
const getNextArrivals = (
  graph: SearchGraph,
  places: readonly Arrival[],
  seen: Set<number>,
): Arrival[] => {
  const arrivals: Arrival[] = [];
  for (const place of places) {
    for (const { node, cost } of getCheckedEdges(graph, place.node)) {
      if (seen.has(node)) continue;
      seen.add(node);
      arrivals.push({ node, cost: place.cost + cost, depth: place.depth + 1, previous: place });
    }
  }
  return arrivals;
};

/**
 * A breadth-first search that keeps only the `beamWidth` nodes of each round that `getEstimate`
 * puts closest to a goal. It looks at few nodes, and may miss the best path or every path.
 */
export const getBeamSearch = (
  graph: SearchGraph,
  getEstimate: (node: number) => number,
  beamWidth: number,
): SearchResult => {
  assertWholeNumber(beamWidth, 1, "beam width");
  const start = requireNode(graph.start, graph.nodeCount);
  const seen = new Set([start]);
  const arrivals: Arrival[] = [];
  let beam: Arrival[] = [{ node: start, cost: 0, depth: 0, previous: null }];
  while (beam.length > 0) {
    for (const place of beam) {
      arrivals.push(place);
      if (graph.isGoal(place.node)) return getSearchResult(arrivals, graph.isGoal);
    }
    const next = getNextArrivals(graph, beam, seen);
    beam = getSortedItems(next, ({ node }) => getEstimate(node)).slice(0, beamWidth);
  }
  return getSearchResult(arrivals, graph.isGoal);
};
