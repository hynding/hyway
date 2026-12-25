import { getRequiredItem, getShortestSteps, isSameGridPoint } from "hyway/core";
import { cellAt, cellIndex, slidePath } from "./board.ts";
import { DIRECTIONS } from "./constants.ts";
import type { Direction, GameState, GridPoint, Level } from "./types.ts";

/** Where a slide from one cell ends and the gems it passes, as bits. A blocked slide ends where it began. */
interface Stop {
  cell: number;
  gems: number;
}

function gemBits(gems: readonly GridPoint[], path: readonly GridPoint[]): number {
  return gems.reduce(
    (bits, gem, bit) =>
      path.some((point) => isSameGridPoint(point, gem)) ? bits | (1 << bit) : bits,
    0,
  );
}

/** The stops of the slides from one cell, in the order of `DIRECTIONS`. */
function cellStops(level: Level, gems: readonly GridPoint[], cell: number): Stop[] {
  const from = cellAt(cell, level.width);
  return DIRECTIONS.map((direction) => {
    const path = slidePath(level, from, direction);
    const last = path[path.length - 1] ?? from;
    return { cell: cellIndex(last, level.width), gems: gemBits(gems, path) };
  });
}

/**
 * The fewest slides that collect every gem left, from where the piece is now; empty when none are
 * left and null when they can't all be collected. Ties go to the direction first in `DIRECTIONS`.
 *
 * Searches over (cell, collected gems): a node is `cell << gemCount | collected`, and a step is a
 * place in `DIRECTIONS`.
 */
export function solve(state: GameState): Direction[] | null {
  const { level, gems } = state;
  if (gems.length === 0) return [];
  const gemCount = gems.length;
  const cellCount = level.width * level.height;
  const everyGem = (1 << gemCount) - 1;
  const stops = Array.from({ length: cellCount }, (_, cell) => cellStops(level, gems, cell));
  const steps = getShortestSteps(
    {
      nodeCount: cellCount << gemCount,
      stepCount: DIRECTIONS.length,
      start: cellIndex(state.piece, level.width) << gemCount,
    },
    (node, step) => {
      const stop = getRequiredItem(getRequiredItem(stops, node >> gemCount), step);
      return (stop.cell << gemCount) | (node & everyGem) | stop.gems;
    },
    (node) => (node & everyGem) === everyGem,
  );
  return steps?.map((step) => getRequiredItem(DIRECTIONS, step)) ?? null;
}
