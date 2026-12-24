/** A graph of numbered nodes, each left by the same numbered steps. */
export interface StepGraph {
  /** Nodes, numbered from 0. */
  nodeCount: number;
  /** Steps that leave each node, numbered from 0. */
  stepCount: number;
  /** The node the search starts from. */
  start: number;
}
