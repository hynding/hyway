import { requireNode } from "../../data-structures/graphs/requireNode.js";
import type { SearchGraph } from "./SearchGraph.js";
import type { WeightedEdge } from "./WeightedEdge.js";

/**
 * The edges that leave `node`. Throws a RangeError when one leads outside the graph or costs less
 * than 0, which no search here allows for.
 */
export const getCheckedEdges = (
  { nodeCount, getEdges }: SearchGraph,
  node: number,
): readonly WeightedEdge[] => {
  const edges = getEdges(node);
  for (const edge of edges) {
    requireNode(edge.node, nodeCount);
    if (!(edge.cost >= 0)) {
      throw new RangeError(`the edge from node ${node} to node ${edge.node} must cost at least 0`);
    }
  }
  return edges;
};
