import { Graph } from "./Graph.js";

/** A directed graph that refuses any edge that would close a cycle. Nodes are told apart by their `nodeIdKey`. */
export class DirectAcyclicGraph<
  DagNode,
  DagNodeIdKey extends keyof DagNode,
> extends Graph<DagNode> {
  private readonly children = new Map<string, DagNode[]>();
  private readonly nodeIdKey: DagNodeIdKey;

  constructor(rootNode: DagNode, nodeIdKey: DagNodeIdKey) {
    super([rootNode]);
    this.nodeIdKey = nodeIdKey;
    this.children.set(this.getNodeId(rootNode), []);
  }

  /**
   * Adds an edge from the node `fromId` to `node`, adding `node` when it is new.
   * Throws a RangeError when `fromId` is unknown, the edge exists, or it would close a cycle.
   */
  addEdge(fromId: string, node: DagNode): void {
    const siblings = this.children.get(fromId);
    if (siblings === undefined) {
      throw new RangeError(`No node has the id "${fromId}"`);
    }
    const toId = this.getNodeId(node);
    if (siblings.some((sibling) => this.getNodeId(sibling) === toId)) {
      throw new RangeError("This edge already exists");
    }
    if (this.isReachable(toId, fromId)) {
      throw new RangeError("Adding this edge will create a cycle");
    }
    if (!this.children.has(toId)) {
      this.nodes.push(node);
      this.children.set(toId, []);
    }
    siblings.push(node);
  }

  /** Every node, each one before all the nodes its edges lead to. */
  topologicalSort(): DagNode[] {
    const visited = new Set<string>();
    const finished: DagNode[] = [];
    const visit = (node: DagNode): void => {
      const id = this.getNodeId(node);
      if (visited.has(id)) return;
      visited.add(id);
      this.getChildren(id).forEach(visit);
      finished.push(node);
    };
    this.nodes.forEach(visit);
    return finished.reverse();
  }

  private getNodeId(dagNode: DagNode): string {
    return String(dagNode[this.nodeIdKey]);
  }

  private getChildren(id: string): DagNode[] {
    return this.children.get(id) ?? [];
  }

  /** Whether a path of edges leads from `fromId` to `toId`; a node reaches itself. */
  private isReachable(fromId: string, toId: string): boolean {
    if (fromId === toId) return true;
    return this.getChildren(fromId).some((child) => this.isReachable(this.getNodeId(child), toId));
  }
}
