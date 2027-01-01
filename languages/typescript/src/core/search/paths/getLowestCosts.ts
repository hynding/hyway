import { getBestFirstArrivals } from "./getBestFirstArrivals.js";
import type { SearchGraph } from "./SearchGraph.js";

/**
 * Dijkstra's algorithm: the least it costs to get from the start to each node, by node, and null for
 * a node it does not reach. It ends at the first goal, so a graph without one gives every node.
 */
export const getLowestCosts = (graph: SearchGraph): (number | null)[] => {
  const arrivals = getBestFirstArrivals(graph, ({ cost }) => cost);
  const costs = new Array<number | null>(graph.nodeCount).fill(null);
  for (const { node, cost } of arrivals) costs[node] = cost;
  return costs;
};
