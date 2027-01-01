import type { BlockMove } from "./BlockMove.ts";
import { TABLE } from "./TABLE.ts";

/**
 * The towers after the moves of one step. Places stay where they are, so that the others do not
 * shift: an emptied one is kept as an empty text, and used again for a block put on the table.
 */
export const getMovedTowers = (
  towers: readonly string[],
  moves: readonly BlockMove[],
): string[] => {
  const moved = new Set(moves.map(({ block }) => block));
  // The moved blocks are all on top, so they come off before any is put down.
  const next = towers.map((tower) => (moved.has(tower.slice(-1)) ? tower.slice(0, -1) : tower));
  for (const { block, to } of moves) {
    const place = next.findIndex((tower) => (to === TABLE ? tower === "" : tower.endsWith(to)));
    if (place === -1) next.push(block);
    else next[place] = `${next[place] ?? ""}${block}`;
  }
  return next;
};
