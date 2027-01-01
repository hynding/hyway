import {
  DIRECTIONS,
  getGridPoints,
  getSteppedPoint,
  type GridPoint,
  isPointInGrid,
  type WeightedEdge,
} from "hyway/core";
import { getListedNumbers } from "../../lab/getListedNumbers.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { GOAL, GRID, GROUND_COST, MUD_COST, MUD_SHARE, START } from "./constants.ts";
import type { PathMap } from "./PathMap.ts";

const PERCENT = 100;

const getNode = ({ x, y }: GridPoint): number => y * GRID.width + x;
const getPoint = (node: number): GridPoint => ({
  x: node % GRID.width,
  y: Math.floor(node / GRID.width),
});

/** What each cell costs: walls and mud by chance, and walls put down or taken away by hand. */
const getCosts = (values: LabValues): (number | null)[] => {
  const random = getValuesRandom(values);
  const wallShare = getNumberValue(values, "walls") / PERCENT;
  const changed = new Set(getListedNumbers(values.changed));
  return getGridPoints(GRID).map((_, node) => {
    const isWall = random() < wallShare;
    const ground = random() < MUD_SHARE ? MUD_COST : GROUND_COST;
    if (node === getNode(START) || node === getNode(GOAL)) return GROUND_COST;
    return isWall === changed.has(node) ? ground : null;
  });
};

/** The map that a lab's settings say. */
export const getPathMap = (values: LabValues): PathMap => {
  const costs = getCosts(values);
  const getEdges = (node: number): WeightedEdge[] =>
    DIRECTIONS.flatMap((direction) => {
      const point = getSteppedPoint(getPoint(node), direction);
      if (!isPointInGrid(point, GRID.width, GRID.height)) return [];
      const cost = costs[getNode(point)] ?? null;
      return cost === null ? [] : [{ node: getNode(point), cost }];
    });
  return {
    costs,
    graph: {
      nodeCount: costs.length,
      start: getNode(START),
      getEdges,
      isGoal: (node) => node === getNode(GOAL),
    },
    getEstimate: (node) => {
      const { x, y } = getPoint(node);
      return Math.abs(x - GOAL.x) + Math.abs(y - GOAL.y);
    },
    getPoint,
  };
};
