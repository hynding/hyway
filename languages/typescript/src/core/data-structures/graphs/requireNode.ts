/** The node, when a graph of `nodeCount` nodes has it; otherwise throws a RangeError that names both. */
export const requireNode = (node: number, nodeCount: number): number => {
  if (!Number.isInteger(node) || node < 0 || node >= nodeCount) {
    throw new RangeError(`node ${node} is outside a graph of ${nodeCount} nodes`);
  }
  return node;
};
