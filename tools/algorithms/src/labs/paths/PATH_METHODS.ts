import {
  getAStarSearch,
  getBeamSearch,
  getBreadthFirstSearch,
  getDepthFirstSearch,
  getGreedyBestFirstSearch,
  getIterativeDeepeningSearch,
  getUniformCostSearch,
  type SearchResult,
} from "hyway/core";
import type { LabMethod } from "../../lab/LabMethod.ts";
import { MAX_VISITS } from "./constants.ts";
import type { PathMap } from "./PathMap.ts";

interface PathMethod extends LabMethod {
  /** What the search finds, or null for a method that looks for no one cell. */
  readonly getResult: ((map: PathMap, beamWidth: number) => SearchResult) | null;
  /** What to watch for. */
  readonly note: string;
}

/** The ways to look for a path. */
export const PATH_METHODS: Readonly<Record<string, PathMethod>> = {
  "a-star": {
    label: "A*",
    sources: ["search/paths/getAStarSearch", "search/paths/getGridPath"],
    getResult: ({ graph, getEstimate }) => getAStarSearch(graph, getEstimate),
    note: "It goes by the cost so far and the steps still to go, so it finds the cheapest way and leaves most of the map alone.",
  },
  "uniform-cost": {
    label: "Uniform cost (Dijkstra)",
    sources: ["search/paths/getUniformCostSearch"],
    getResult: ({ graph }) => getUniformCostSearch(graph),
    note: "It goes by the cost so far alone: the cheapest way, after looking in every direction.",
  },
  "breadth-first": {
    label: "Breadth-first",
    sources: ["search/paths/getBreadthFirstSearch"],
    getResult: ({ graph }) => getBreadthFirstSearch(graph),
    note: "It finds the fewest steps and does not see that mud costs more.",
  },
  "depth-first": {
    label: "Depth-first",
    sources: ["search/paths/getDepthFirstSearch"],
    getResult: ({ graph }) => getDepthFirstSearch(graph),
    note: "It follows one way to its end before it tries another, and takes the first that arrives.",
  },
  greedy: {
    label: "Greedy best-first",
    sources: ["search/paths/getGreedyBestFirstSearch"],
    getResult: ({ graph, getEstimate }) => getGreedyBestFirstSearch(graph, getEstimate),
    note: "It goes by the steps still to go alone: quick, and blind to what the way has cost.",
  },
  beam: {
    label: "Beam",
    sources: ["search/paths/getBeamSearch"],
    getResult: ({ graph, getEstimate }, beamWidth) => getBeamSearch(graph, getEstimate, beamWidth),
    note: "Each round keeps only the few cells closest to the goal, so a dead end can swallow them all.",
  },
  "iterative-deepening": {
    label: "Iterative deepening A*",
    sources: ["search/paths/getIterativeDeepeningSearch"],
    getResult: ({ graph, getEstimate }) =>
      getIterativeDeepeningSearch(graph, getEstimate, MAX_VISITS),
    note: "It remembers only the way it is on, and looks at cells again and again. An open map has too many ways for it: it gives up after 20,000 looks.",
  },
  "lowest-costs": {
    label: "Lowest costs to everywhere",
    sources: ["search/paths/getLowestCosts"],
    getResult: null,
    note: "Dijkstra’s algorithm with no goal: what it costs at least to reach each cell.",
  },
};
