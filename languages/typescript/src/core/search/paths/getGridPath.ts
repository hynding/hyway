import type { GridPoint } from "../../data-structures/grids/GridPoint.js";
import { getSteppedPoint } from "../../data-structures/grids/getSteppedPoint.js";
import { isPointInGrid } from "../../data-structures/grids/isPointInGrid.js";
import { DIRECTIONS } from "../../math/geometry/DIRECTIONS.js";
import { getAStarSearch } from "./getAStarSearch.js";
import type { GridRoute } from "./GridRoute.js";
import type { WeightedEdge } from "./WeightedEdge.js";

const requirePoint = (point: GridPoint, { size: { width, height } }: GridRoute): GridPoint => {
  if (!isPointInGrid(point, width, height)) {
    throw new RangeError(`point ${point.x},${point.y} is outside a grid of ${width}x${height}`);
  }
  return point;
};

/**
 * The cheapest way from one point of a grid to another, up, down, left and right, with both ends in
 * it; null when there is none. `getStepCost` is what it costs to enter a point, 1 or more, or null
 * for a point that is closed. An A* search, whose estimate is the steps left if nothing were closed.
 */
export const getGridPath = (
  route: GridRoute,
  getStepCost: (point: GridPoint) => number | null,
): GridPoint[] | null => {
  const { width, height } = route.size;
  const getNode = ({ x, y }: GridPoint): number => y * width + x;
  const getPoint = (node: number): GridPoint => ({ x: node % width, y: Math.floor(node / width) });
  const goal = requirePoint(route.goal, route);
  const getEdges = (node: number): WeightedEdge[] =>
    DIRECTIONS.flatMap((direction) => {
      const next = getSteppedPoint(getPoint(node), direction);
      const cost = isPointInGrid(next, width, height) ? getStepCost(next) : null;
      if (cost === null) return [];
      if (!(cost >= 1)) throw new RangeError("a step cost must be at least 1");
      return [{ node: getNode(next), cost }];
    });
  const graph = {
    nodeCount: width * height,
    start: getNode(requirePoint(route.start, route)),
    getEdges,
    isGoal: (node: number) => node === getNode(goal),
  };
  const { path } = getAStarSearch(graph, (node) => {
    const { x, y } = getPoint(node);
    return Math.abs(x - goal.x) + Math.abs(y - goal.y);
  });
  return path?.nodes.map(getPoint) ?? null;
};
