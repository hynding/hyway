import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import { PriorityQueue } from "@/core/data-structures/queues/PriorityQueue";
import { getAStarSearch } from "@/core/search/paths/getAStarSearch";
import { getBeamSearch } from "@/core/search/paths/getBeamSearch";
import { getBreadthFirstSearch } from "@/core/search/paths/getBreadthFirstSearch";
import { getDepthFirstSearch } from "@/core/search/paths/getDepthFirstSearch";
import { getGreedyBestFirstSearch } from "@/core/search/paths/getGreedyBestFirstSearch";
import { getGridPath } from "@/core/search/paths/getGridPath";
import { getIterativeDeepeningSearch } from "@/core/search/paths/getIterativeDeepeningSearch";
import { getLowestCosts } from "@/core/search/paths/getLowestCosts";
import { getUniformCostSearch } from "@/core/search/paths/getUniformCostSearch";
import type { SearchGraph } from "@/core/search/paths/SearchGraph";
import type { SearchResult } from "@/core/search/paths/SearchResult";
import { formatPoints } from "../formatPoints";
import { parseList, parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import { parsePoints } from "../parsePoints";
import type { LibraryWorld } from "../world";
import { type AlgorithmsState, getResult } from "./world";

const DEFAULT_MAX_VISITS = 1000;

const getGraph = ({ edges }: AlgorithmsState, start: number, goal: number): SearchGraph => ({
  nodeCount: edges.length,
  start,
  getEdges: (node) => getRequiredItem(edges, node),
  isGoal: (node) => node === goal,
});

/** Runs the search a step names, such as "A*" or "beam of 2". */
const search = (state: AlgorithmsState, name: string, graph: SearchGraph): SearchResult => {
  const getEstimate = (node: number): number =>
    getRequiredItem(getRequiredItem(state.rows, 0), node);
  const [kind = "", setting] = name.split(/ (?:of|within) /);
  switch (kind) {
    case "breadth first":
      return getBreadthFirstSearch(graph);
    case "depth first":
      return getDepthFirstSearch(graph);
    case "uniform cost":
      return getUniformCostSearch(graph);
    case "greedy best first":
      return getGreedyBestFirstSearch(graph, getEstimate);
    case "A*":
      return getAStarSearch(graph, getEstimate);
    case "beam":
      return getBeamSearch(graph, getEstimate, Number(setting));
    case "iterative deepening":
      return getIterativeDeepeningSearch(graph, getEstimate, Number(setting ?? DEFAULT_MAX_VISITS));
    default:
      throw new Error(`unknown search "${name}"`);
  }
};

const findGridPath = (map: readonly string[], start: string, goal: string): string => {
  const size = { width: getRequiredItem(map, 0).length, height: map.length };
  const [from, to] = [start, goal].map((text) => getRequiredItem(parsePoints(text), 0));
  assert.ok(from !== undefined && to !== undefined);
  const path = getGridPath({ size, start: from, goal: to }, ({ x, y }) => {
    const cell = getRequiredItem(getRequiredItem(map, y), x);
    return cell === "#" ? null : Number(cell);
  });
  return path === null ? "none" : formatPoints(path);
};

Given("the weighted edges", function (this: LibraryWorld, table: DataTable) {
  const rows = table.rows().map((row) => row.map(Number));
  const nodeCount = Math.max(...rows.flatMap(([from = 0, to = 0]) => [from, to])) + 1;
  const edges = Array.from({ length: nodeCount }, () => [] as { node: number; cost: number }[]);
  for (const [from = 0, node = 0, cost = 0] of rows) {
    getRequiredItem(edges, from).push({ node, cost });
  }
  this.algorithms.edges = edges;
});

Given("the estimates {string}", function (this: LibraryWorld, estimates: string) {
  this.algorithms.rows = [parseNumbers(estimates)];
});

When(
  "I search for a path from {int} to {int} by {string}",
  function (this: LibraryWorld, start: number, goal: number, name: string) {
    const state = this.algorithms;
    const { path, visited } = search(state, name, getGraph(state, start, goal));
    state.results = new Map([
      ["path", path === null ? "none" : `${path.nodes.join(",")} at ${path.cost}`],
      ["visited", visited.join(",")],
    ]);
  },
);

Then(
  "the found path should be {string} at a cost of {float}",
  function (this: LibraryWorld, path: string, cost: number) {
    assert.strictEqual(getResult(this.algorithms, "path"), `${path} at ${cost}`);
  },
);

Then("no path should be found", function (this: LibraryWorld) {
  assert.strictEqual(getResult(this.algorithms, "path"), "none");
});

Then("the search should have visited {string}", function (this: LibraryWorld, visited: string) {
  assert.strictEqual(getResult(this.algorithms, "visited"), visited);
});

Then(
  "searching for a path from {int} to {int} by {string} should fail with {string}",
  function (this: LibraryWorld, start: number, goal: number, name: string, message: string) {
    const state = this.algorithms;
    const action = (): unknown => search(state, name, getGraph(state, start, goal));
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "the lowest costs from {int} should be {string}",
  function (this: LibraryWorld, start: number, expected: string) {
    const costs = getLowestCosts(getGraph(this.algorithms, start, -1));
    assert.strictEqual(costs.map((cost) => cost ?? "none").join(","), expected);
  },
);

Given("the map", function (this: LibraryWorld, table: DataTable) {
  this.items = table.raw().map(([row = ""]) => row);
});

Then(
  /^the grid path from (\S+) to (\S+) should be "([^"]*)"$/,
  function (this: LibraryWorld, start: string, goal: string, expected: string) {
    assert.strictEqual(findGridPath(this.items, start, goal), expected);
  },
);

Then(
  /^finding the grid path from (\S+) to (\S+) should fail with "([^"]*)"$/,
  function (this: LibraryWorld, start: string, goal: string, message: string) {
    const action = (): unknown => findGridPath(this.items, start, goal);
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "a priority queue of {string} should give {string}",
  function (this: LibraryWorld, items: string, expected: string) {
    const queue = new PriorityQueue<string>();
    for (const [name = "", priority] of parseList(items).map((item) => item.split(":"))) {
      queue.add(name, Number(priority));
    }
    const taken: string[] = [];
    while (queue.size > 0) taken.push(queue.takeFirst() ?? "none");
    assert.strictEqual(taken.join(","), expected);
    assert.strictEqual(queue.takeFirst(), null);
  },
);

Then(
  "a priority queue should refuse an item with {string}",
  function (this: LibraryWorld, message: string) {
    const action = (): void => {
      new PriorityQueue<string>().add("item", NaN);
    };
    assert.strictEqual(getThrownMessage(action), message);
  },
);
