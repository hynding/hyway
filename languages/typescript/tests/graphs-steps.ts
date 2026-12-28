import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import { getDepthFirstSteps } from "@/core/data-structures/graphs/getDepthFirstSteps";
import { getShortestSteps } from "@/core/data-structures/graphs/getShortestSteps";
import { getThrownMessage } from "./machine-learning/world";
import type { LibraryWorld } from "./world";

const findShortestSteps = (nextNodes: number[][], start: number, goal: number): number[] | null =>
  getShortestSteps(
    { nodeCount: nextNodes.length, stepCount: getRequiredItem(nextNodes, 0).length, start },
    (node, step) => getRequiredItem(getRequiredItem(nextNodes, node), step),
    (node) => node === goal,
  );

Given("the next nodes", function (this: LibraryWorld, table: DataTable) {
  this.nextNodes = table.raw().map((row) => row.map(Number));
});

When(
  "I find the shortest steps from {int} to {int}",
  function (this: LibraryWorld, start: number, goal: number) {
    this.text = findShortestSteps(this.nextNodes, start, goal)?.join(",") ?? "none";
  },
);

When(
  "I search depth first from {int} to {int} through at most {int} nodes",
  function (this: LibraryWorld, start: number, goal: number, maxNodes: number) {
    const getStepsOf = (node: number): number[] => getRequiredItem(this.nextNodes, node);
    const steps = getDepthFirstSteps(start, maxNodes, {
      getSteps: (node) => [...getStepsOf(node).keys()],
      getNextNode: (node, step) => getRequiredItem(getStepsOf(node), step),
      isGoal: (node) => node === goal,
      getKey: (node) => node,
    });
    this.text = steps?.join(",") ?? "none";
  },
);

Then("the depth first steps should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then("the shortest steps should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then(
  "finding the shortest steps from {int} to {int} should fail with {string}",
  function (this: LibraryWorld, start: number, goal: number, message: string) {
    const action = (): unknown => findShortestSteps(this.nextNodes, start, goal);
    assert.strictEqual(getThrownMessage(action), message);
  },
);
