import type { Direction } from "../../math/geometry/Direction.js";
import { DIRECTIONS } from "../../math/geometry/DIRECTIONS.js";
import { getRequiredItem } from "../arrays/getRequiredItem.js";
import { getShortestSteps } from "../graphs/getShortestSteps.js";
import type { GridPoint } from "./GridPoint.js";
import { isSameGridPoint } from "./isSameGridPoint.js";

/** The search keeps one bit per target, so its work can double with each. */
const MAX_TARGETS = 20;

type GetPath = (from: GridPoint, direction: Direction) => GridPoint[];

/** Where one move from a stop ends, as the place of that stop, and the targets it passes, as bits. */
interface Move {
  end: number;
  targets: number;
}

const getTargetBits = (targets: readonly GridPoint[], path: readonly GridPoint[]): number =>
  targets.reduce(
    (bits, target, place) =>
      path.some((point) => isSameGridPoint(point, target)) ? bits | (1 << place) : bits,
    0,
  );

/** The moves from every point a run of moves can stop at, the start first; one per direction. */
const getStops = (start: GridPoint, targets: readonly GridPoint[], getPath: GetPath): Move[][] => {
  const getKey = (point: GridPoint): string => `${point.x},${point.y}`;
  const places = new Map([[getKey(start), 0]]);
  const points = [start];
  const getPlace = (point: GridPoint): number => {
    const known = places.get(getKey(point));
    if (known !== undefined) return known;
    places.set(getKey(point), points.length);
    return points.push(point) - 1;
  };
  const stops: Move[][] = [];
  // Points found on the way are looked at in their turn.
  for (const point of points) {
    const moves = DIRECTIONS.map((direction) => {
      const path = getPath(point, direction);
      const end = getPlace(path.at(-1) ?? point);
      return { end, targets: getTargetBits(targets, path) };
    });
    stops.push(moves);
  }
  return stops;
};

/**
 * The fewest directions to move in from `start` that pass every one of `targets`, or null when
 * they cannot all be passed; empty when the start is all there is to pass. `getPath` gives the
 * points passed when leaving a point in a direction, ending where the move stops, and is empty
 * for a move that leads nowhere. Of two equally short ways, the one whose directions come first in
 * `DIRECTIONS` wins. The work can double with each target, so there may be at most 20.
 */
export const getVisitingDirections = (
  start: GridPoint,
  targets: readonly GridPoint[],
  getPath: GetPath,
): Direction[] | null => {
  const count = targets.length;
  if (count > MAX_TARGETS) throw new RangeError(`targets must be at most ${MAX_TARGETS}`);
  const all = (1 << count) - 1;
  const passed = getTargetBits(targets, [start]);
  if (passed === all) return [];
  const stops = getStops(start, targets, getPath);
  const reachable = stops.flat().reduce((bits, move) => bits | move.targets, passed);
  if (reachable !== all) return null;
  // A node is a stop and the targets passed on the way to it: `place << count | targets`.
  const steps = getShortestSteps(
    { nodeCount: stops.length << count, stepCount: DIRECTIONS.length, start: passed },
    (node, step) => {
      const move = getRequiredItem(getRequiredItem(stops, node >> count), step);
      return (move.end << count) | (node & all) | move.targets;
    },
    (node) => (node & all) === all,
  );
  return steps?.map((step) => getRequiredItem(DIRECTIONS, step)) ?? null;
};
