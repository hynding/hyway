import type { Direction } from "../../math/geometry/Direction.js";
import { DIRECTIONS } from "../../math/geometry/DIRECTIONS.js";
import { getRandomItem } from "../arrays/getRandomItem.js";
import { getRequiredItem } from "../arrays/getRequiredItem.js";
import type { GridPoint } from "./GridPoint.js";
import type { WalkPlan } from "./WalkPlan.js";

/**
 * The points a random walk passes, each once and without its start, in the order it first reaches
 * them. `getPath` gives the points passed when leaving a point in a direction, ending where the
 * walk stops; each step takes one of the paths that lead somewhere, one random number per step,
 * and the walk ends early where none does.
 */
export const getRandomWalk = (
  { start, stepCount }: WalkPlan,
  getPath: (from: GridPoint, direction: Direction) => GridPoint[],
  random: () => number = Math.random,
): GridPoint[] => {
  const getKey = (point: GridPoint): string => `${point.x},${point.y}`;
  const passed = new Set([getKey(start)]);
  const walked: GridPoint[] = [];
  let current = start;
  for (let step = 0; step < stepCount; step++) {
    const paths = DIRECTIONS.map((direction) => getPath(current, direction));
    const path = getRandomItem(
      paths.filter((points) => points.length > 0),
      random,
    );
    if (path === null) break;
    for (const point of path) {
      if (passed.has(getKey(point))) continue;
      passed.add(getKey(point));
      walked.push(point);
    }
    current = getRequiredItem(path, path.length - 1);
  }
  return walked;
};
