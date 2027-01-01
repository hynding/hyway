import { requireNode } from "../../data-structures/graphs/requireNode.js";
import { PriorityQueue } from "../../data-structures/queues/PriorityQueue.js";
import type { Arrival } from "./Arrival.js";
import { getCheckedEdges } from "./getCheckedEdges.js";
import type { SearchGraph } from "./SearchGraph.js";

/**
 * The first arrival at each node, in the order the search looks at them, up to the first goal.
 * It always goes on from the arrival of the lowest priority, the earliest found of equal ones, so
 * the priority alone makes it a breadth-first, depth-first, lowest-cost or A* search.
 */
export const getBestFirstArrivals = (
  graph: SearchGraph,
  getPriority: (arrival: Arrival) => number,
): Arrival[] => {
  const arrivals: Arrival[] = [];
  const seen = new Set<number>();
  const frontier = new PriorityQueue<Arrival>();
  const start = requireNode(graph.start, graph.nodeCount);
  frontier.add({ node: start, cost: 0, depth: 0, previous: null }, 0);
  for (let place = frontier.takeFirst(); place !== null; place = frontier.takeFirst()) {
    if (seen.has(place.node)) continue;
    seen.add(place.node);
    arrivals.push(place);
    if (graph.isGoal(place.node)) return arrivals;
    for (const { node, cost } of getCheckedEdges(graph, place.node)) {
      if (seen.has(node)) continue;
      const next = { node, cost: place.cost + cost, depth: place.depth + 1, previous: place };
      frontier.add(next, getPriority(next));
    }
  }
  return arrivals;
};
