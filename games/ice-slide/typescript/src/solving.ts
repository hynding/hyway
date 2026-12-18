import { getRequiredItem } from "hyway/core";
import { cellAt, cellIndex, isSameCell, slidePath } from "./board.ts";
import { DIRECTIONS } from "./constants.ts";
import type { Direction, GameState, GridPoint, Level } from "./types.ts";

/** A slide from one cell: the index of its direction, where it stops and the gems it passes, as bits. */
interface Move {
  step: number;
  to: number;
  gems: number;
}

/**
 * A breadth-first search over (cell, collected gems). A node is `cell << gemCount | collected`;
 * `parent` is -1 for a node not reached yet, and the start is its own parent.
 */
interface Search {
  moves: Move[][];
  gemCount: number;
  parent: Int32Array;
  step: Int8Array;
}

function gemBits(gems: readonly GridPoint[], path: readonly GridPoint[]): number {
  return gems.reduce(
    (bits, gem, bit) => (path.some((point) => isSameCell(point, gem)) ? bits | (1 << bit) : bits),
    0,
  );
}

function cellMoves(level: Level, gems: readonly GridPoint[], cell: number): Move[] {
  const from = cellAt(cell, level.width);
  return DIRECTIONS.flatMap((direction, step) => {
    const path = slidePath(level, from, direction);
    const last = path[path.length - 1];
    if (last === undefined) return [];
    return [{ step, to: cellIndex(last, level.width), gems: gemBits(gems, path) }];
  });
}

function tracePath(search: Search, end: number): Direction[] {
  const path: Direction[] = [];
  let node = end;
  while (getRequiredItem(search.parent, node) !== node) {
    path.unshift(getRequiredItem(DIRECTIONS, getRequiredItem(search.step, node)));
    node = getRequiredItem(search.parent, node);
  }
  return path;
}

/** Visits every unvisited neighbour of `node`; returns a node with every gem, or null. */
function expand(search: Search, node: number, queue: number[]): number | null {
  const all = (1 << search.gemCount) - 1;
  for (const move of getRequiredItem(search.moves, node >> search.gemCount)) {
    const next = (move.to << search.gemCount) | (node & all) | move.gems;
    if (getRequiredItem(search.parent, next) !== -1) continue;
    search.parent[next] = node;
    search.step[next] = move.step;
    if ((next & all) === all) return next;
    queue.push(next);
  }
  return null;
}

/**
 * The fewest slides that collect every gem left, from where the piece is now; empty when none are
 * left and null when they can't all be collected. Ties go to the direction first in `DIRECTIONS`.
 */
export function solve(state: GameState): Direction[] | null {
  const { level, gems } = state;
  if (gems.length === 0) return [];
  const cells = level.width * level.height;
  const search: Search = {
    moves: Array.from({ length: cells }, (_, cell) => cellMoves(level, gems, cell)),
    gemCount: gems.length,
    parent: new Int32Array(cells << gems.length).fill(-1),
    step: new Int8Array(cells << gems.length),
  };
  const start = cellIndex(state.piece, level.width) << gems.length;
  search.parent[start] = start;
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const end = expand(search, getRequiredItem(queue, head), queue);
    if (end !== null) return tracePath(search, end);
  }
  return null;
}
