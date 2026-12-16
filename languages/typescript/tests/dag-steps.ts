import assert from "assert";
import { Given, Then } from "@cucumber/cucumber";
import { DirectAcyclicGraph } from "@/core/data-structures/graphs/DirectAcyclicGraph";
import { getPresent, type GraphNode, type LibraryWorld } from "./world";

const EDGES: readonly (readonly [string, string])[] = [
  ["a", "d"],
  ["a", "b"],
  ["a", "e"],
  ["d", "e"],
  ["b", "e"],
  ["b", "g"],
  ["b", "c"],
  ["e", "f"],
  ["c", "g"],
  ["g", "f"],
];

const graphNode = (id: string): GraphNode => ({ id, value: id.toUpperCase() });

Given("the test nodes", function (this: LibraryWorld) {
  const graph = new DirectAcyclicGraph<GraphNode, "id">(graphNode("a"), "id");
  for (const [from, to] of EDGES) graph.addEdge(from, graphNode(to));
  this.graph = graph;
});

Then(
  "adding the edge from {string} to {string} again should fail with {string}",
  function (this: LibraryWorld, from: string, to: string, message: string) {
    const graph = getPresent(this.graph, "the graph");
    assert.throws(() => {
      graph.addEdge(from, graphNode(to));
    }, new Error(message));
  },
);
