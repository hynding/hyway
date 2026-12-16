import { getRandomInteger } from "hyway/core";
import { tileIndex } from "./board.ts";
import type { Board } from "./board.ts";
import { boardLanes, lanePoint } from "./lanes.ts";
import type { Drop, Lane, Options, Rng, Tile } from "./types.ts";

/** A board part-way through a move, with each lane's next tile. */
export interface Settling {
  board: Board;
  incoming: readonly Tile[];
}

/** A random tile kind. */
export function randomTile(tileKinds: number, random: Rng): Tile {
  return getRandomInteger(0, tileKinds - 1, random);
}

/** One incoming tile for each lane, in lane order. */
export function incomingTiles(lanes: readonly Lane[], tileKinds: number, random: Rng): Tile[] {
  return lanes.map(() => randomTile(tileKinds, random));
}

/** Packs one lane's tiles away from its side's edge, returning the drops for the tiles that moved. */
function packedLane(tiles: (Tile | null)[], lane: Lane, width: number): Drop[] {
  const drops: Drop[] = [];
  let to = lane.cells.length - 1;
  for (let from = lane.cells.length - 1; from >= 0; from--) {
    const tile = tiles[tileIndex(lane.cells[from], width)];
    if (tile === null) continue;
    tiles[tileIndex(lane.cells[from], width)] = null;
    tiles[tileIndex(lane.cells[to], width)] = tile;
    if (from !== to) drops.push({ from: lane.cells[from], to: lane.cells[to], tile, isNew: false });
    to--;
  }
  return drops;
}

/**
 * Packs each lane's tiles away from its side's edge and fills the gap from the edge: the lane's incoming
 * tile goes deepest, and a fresh random tile queues behind each one that enters.
 */
export function refilled(
  settling: Settling,
  options: Required<Options>,
  random: Rng,
): Settling & { drops: Drop[] } {
  const { width } = settling.board;
  const tiles = [...settling.board.tiles];
  const incoming = [...settling.incoming];
  const drops: Drop[] = [];
  boardLanes(options).forEach((lane, laneIndex) => {
    drops.push(...packedLane(tiles, lane, width));
    // Packing leaves the empty cells at the edge end of the lane.
    const gap = lane.cells.filter((cell) => tiles[tileIndex(cell, width)] === null).length;
    for (let entered = 0; entered < gap; entered++) {
      const tile = incoming[laneIndex];
      incoming[laneIndex] = randomTile(options.tileKinds, random);
      const to = lane.cells[gap - 1 - entered];
      tiles[tileIndex(to, width)] = tile;
      drops.push({ from: lanePoint(lane, -1 - entered, options), to, tile, isNew: true });
    }
  });
  return { board: { ...settling.board, tiles }, incoming, drops };
}
