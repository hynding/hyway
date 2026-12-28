/** What a depth-first search asks about the nodes it comes to. */
export interface DepthFirstRules<Node, Step> {
  /** The steps worth taking from a node, the most promising first. */
  getSteps: (node: Node) => readonly Step[];
  /** Where a step from a node leads. */
  getNextNode: (node: Node, step: Step) => Node;
  /** Whether a node ends the search. */
  isGoal: (node: Node) => boolean;
  /** What tells nodes apart, as values JSON can hold: nodes of equal keys are looked at once. */
  getKey: (node: Node) => unknown;
}
