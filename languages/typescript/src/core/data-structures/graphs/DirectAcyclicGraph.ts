import { Graph } from "./Graph.js";

export class DirectAcyclicGraph<
  DagNode,
  DagNodeIdKey extends keyof DagNode,
> extends Graph<DagNode> {
  private readonly adjacencyMap: Map<string, DagNode[]>;
  private readonly nodeIdKey: DagNodeIdKey;

  constructor(rootNode: DagNode, nodeIdKey: DagNodeIdKey) {
    super([rootNode]);
    this.nodeIdKey = nodeIdKey;
    this.adjacencyMap = new Map<string, DagNode[]>();
    this.adjacencyMap.set(this.getNodeId(rootNode), []);
  }
  private getNodeId(dagNode: DagNode): string {
    return String(dagNode[this.nodeIdKey]);
  }
  addEdge(id: string, dagNode: DagNode): void {
    const dagNodeId = this.getNodeId(dagNode);
    if (this.adjacencyMap.get(id)?.some((n) => this.getNodeId(n) === dagNodeId) === true) {
      throw new Error("Adding this edge will create a cycle");
    }
    if (!this.adjacencyMap.has(id)) {
      this.nodes.push(dagNode);
      this.adjacencyMap.set(id, []);
    }
    this.adjacencyMap.get(id)?.push(dagNode);
  }
  topologicalSortUtil(
    dagNode: DagNode,
    visited: Record<string, boolean | undefined> = {},
    stack: DagNode[] = [],
  ): void {
    const id = this.getNodeId(dagNode);
    visited[id] = true;
    if (this.adjacencyMap.has(id)) {
      for (const n of this.adjacencyMap.get(id) ?? []) {
        if (!visited[id]) {
          this.topologicalSortUtil(n, visited, stack);
        }
      }
    }
    stack.push(dagNode);
  }
  topologicalSort(): DagNode[] {
    const visited = {} as Record<string, boolean>;
    const stack: DagNode[] = [];
    this.nodes.forEach((dagNode) => {
      const id = this.getNodeId(dagNode);
      if (visited[id] !== true) {
        this.topologicalSortUtil(dagNode, visited, stack);
      }
    });
    return stack;
  }

  print(): void {
    for (const [key, value] of this.adjacencyMap) {
      console.log(key, "->", value);
    }
  }
}
